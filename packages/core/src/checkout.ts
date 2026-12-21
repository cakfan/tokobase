import { and, eq, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@tokobase/db/schema";
import { orderEvents, orderItems, orders, payments, productVariants } from "@tokobase/db/schema";
import { assertRupiah, type CheckoutInput } from "@tokobase/shared";
import type { ShippingQuote } from "./shipping";

type Db = DrizzleD1Database<typeof schema>;
type VariantRow = typeof productVariants.$inferSelect;

export class CheckoutError extends Error {
  constructor(
    public readonly code:
      | "variant_not_found"
      | "out_of_stock"
      | "shipping_failed"
      | "payment_failed"
      | "internal_error",
    message: string,
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

export interface CheckoutPaymentInput {
  paymentId: string;
  orderNumber: string;
  amount: number;
  method?: string;
  customer: { email: string; phone?: string | null };
  expiresAt: Date;
  returnUrl: string;
}

/** Detail yang diisi adapter provider; core tidak tahu aturan provider mana pun. */
export interface CheckoutPaymentDetails {
  amount?: number;
  providerRef?: string | null;
  paymentUrl?: string;
  instructions?: Record<string, unknown>;
}

export interface CheckoutOptions {
  expiresInMinutes?: number;
  returnUrl?: string;
  preparePayment?: (input: CheckoutPaymentInput) => Promise<CheckoutPaymentDetails>;
  quoteShipping?: (input: {
    subtotal: number;
    items: CheckoutInput["items"];
    destination: CheckoutInput["shippingAddress"] | null;
  }) => Promise<ShippingQuote>;
}

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  status: "awaiting_payment";
  subtotal: number;
  shippingCost: number;
  discountTotal: number;
  total: number;
  expiresAt: Date;
  paymentId: string;
  paymentStatus: "pending";
  customerEmail: string;
  shipping: ShippingQuote;
  payment: {
    id: string;
    amount: number; // jumlah tepat yang harus dibayar (bisa termasuk kode unik)
    providerRef: string | null;
    paymentUrl: string | null;
    instructions: Record<string, unknown> | null;
  };
}

type Aggregated = { variantId: string; quantity: number; variant: VariantRow };

function orderNumber(now: Date): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(3)))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `INV-${date}-${suffix}`;
}

async function releaseStock(db: Db, items: Aggregated[]): Promise<void> {
  if (!items.length) return;
  const statements = items.map((item) =>
    db
      .update(productVariants)
      .set({ reserved: sql`${productVariants.reserved} - ${item.quantity}` })
      .where(eq(productVariants.id, item.variantId)),
  );
  await db.batch(statements as unknown as [(typeof statements)[0], ...(typeof statements)[0][]]);
}

/** Hitung total di server, buat pesanan, dan tahan stok dengan UPDATE bersyarat. */
export async function createCheckout(
  db: Db,
  input: CheckoutInput,
  options: CheckoutOptions = {},
): Promise<CheckoutResult> {
  // Satu varian bisa muncul lebih dari sekali di keranjang; gabungkan dulu.
  const quantities = new Map<string, number>();
  for (const item of input.items) {
    quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
  }

  const ids = [...quantities.keys()];
  const variants = await db.select().from(productVariants).where(inArray(productVariants.id, ids));
  if (variants.length !== ids.length) {
    throw new CheckoutError("variant_not_found", "Salah satu varian tidak ditemukan.");
  }

  const aggregated: Aggregated[] = variants.map((variant) => ({
    variantId: variant.id,
    quantity: quantities.get(variant.id)!,
    variant,
  }));

  for (const item of aggregated) {
    if (item.variant.stock - item.variant.reserved < item.quantity) {
      throw new CheckoutError("out_of_stock", `Stok ${item.variant.sku} tidak mencukupi.`);
    }
  }

  const subtotal = aggregated.reduce((sum, item) => sum + item.variant.price * item.quantity, 0);

  let shipping: ShippingQuote = { cost: 0, label: "tanpa ongkos kirim" };
  if (options.quoteShipping) {
    try {
      shipping = await options.quoteShipping({
        subtotal,
        items: input.items,
        destination: input.shippingAddress ?? null,
      });
      shipping.cost = assertRupiah(shipping.cost);
    } catch (err) {
      throw new CheckoutError(
        "shipping_failed",
        err instanceof Error ? err.message : "Gagal menghitung ongkos kirim.",
      );
    }
  }
  const shippingCost = shipping.cost;
  const discountTotal = 0; // kupon belum ada
  const total = subtotal + shippingCost - discountTotal;

  // Tahan stok lebih dulu. Guard di `where` mencegah oversell bila dua checkout bersamaan.
  const reservations = aggregated.map((item) =>
    db
      .update(productVariants)
      .set({ reserved: sql`${productVariants.reserved} + ${item.quantity}` })
      .where(
        and(
          eq(productVariants.id, item.variantId),
          sql`${productVariants.stock} - ${productVariants.reserved} >= ${item.quantity}`,
        ),
      ),
  );
  const results = await db.batch(reservations as unknown as [(typeof reservations)[0], ...(typeof reservations)[0][]]);

  const applied: Aggregated[] = [];
  let declined = false;
  aggregated.forEach((item, index) => {
    // Drizzle mengembalikan D1Result apa adanya: jumlah baris ada di `meta.changes`.
    const result = results[index] as { meta?: { changes?: number } } | undefined;
    const changes = result?.meta?.changes ?? 0;
    if (changes === 1) applied.push(item);
    else declined = true;
  });

  if (declined) {
    await releaseStock(db, applied);
    throw new CheckoutError("out_of_stock", "Stok berubah saat checkout. Silakan coba lagi.");
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + (options.expiresInMinutes ?? 15) * 60_000);
  const orderId = crypto.randomUUID();
  const paymentId = crypto.randomUUID();
  const number = orderNumber(now);

  let details: CheckoutPaymentDetails = {};
  if (options.preparePayment) {
    try {
      details = await options.preparePayment({
        paymentId,
        orderNumber: number,
        amount: total,
        method: input.paymentMethod,
        customer: { email: input.email, phone: input.phone ?? null },
        expiresAt,
        returnUrl: options.returnUrl ?? ""
      });
    } catch (err) {
      await releaseStock(db, aggregated);
      throw new CheckoutError(
        "payment_failed",
        err instanceof Error ? err.message : "Gagal menyiapkan pembayaran.",
      );
    }
  }

  const payableAmount = details.amount === undefined ? total : assertRupiah(details.amount);

  const statements = [
    db.insert(orders).values({
      id: orderId,
      number,
      status: "awaiting_payment",
      customerEmail: input.email,
      customerPhone: input.phone ?? null,
      shippingAddress: input.shippingAddress ?? null,
      subtotal,
      shippingCost,
      discountTotal,
      total,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(orderEvents).values({
      id: crypto.randomUUID(),
      orderId,
      fromStatus: null,
      toStatus: "awaiting_payment",
      actor: "customer",
      reason: "checkout",
      createdAt: now,
    }),
    db.insert(payments).values({
      id: paymentId,
      orderId,
      provider: input.paymentProvider,
      method: input.paymentMethod ?? null,
      amount: payableAmount,
      providerRef: details.providerRef ?? null,
      paymentUrl: details.paymentUrl ?? null,
      instructions: details.instructions ?? null,
      status: "pending",
      expiresAt,
      createdAt: now,
      updatedAt: now,
    }),
    ...aggregated.map((item) =>
      db.insert(orderItems).values({
        id: crypto.randomUUID(),
        orderId,
        variantId: item.variantId,
        sku: item.variant.sku,
        name: item.variant.name,
        unitPrice: item.variant.price,
        quantity: item.quantity,
        lineTotal: item.variant.price * item.quantity,
      }),
    ),
  ];

  try {
    await db.batch(statements as unknown as [(typeof statements)[0], ...(typeof statements)[0][]]);
  } catch (err) {
    console.error("checkout: failed to create order", err);
    await releaseStock(db, aggregated);
    throw new CheckoutError("internal_error", "Gagal membuat pesanan. Stok dikembalikan.");
  }

  return {
    orderId,
    orderNumber: number,
    status: "awaiting_payment",
    subtotal,
    shippingCost,
    discountTotal,
    total,
    expiresAt,
    paymentId,
    paymentStatus: "pending",
    customerEmail: input.email,
    shipping,
    payment: {
      id: paymentId,
      amount: payableAmount,
      providerRef: details.providerRef ?? null,
      paymentUrl: details.paymentUrl ?? null,
      instructions: details.instructions ?? null,
    },
  };
}
