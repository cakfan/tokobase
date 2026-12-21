import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@tokobase/db/schema";
import {
  orders,
  orderEvents,
  orderItems,
  paymentEvents,
  payments,
  productVariants,
  type PaymentStatus,
} from "@tokobase/db/schema";
import { canTransitionOrder, canTransitionPayment } from "./state-machine";

type Db = DrizzleD1Database<typeof schema>;

/* ------------------------------------------------------------------ */
/* 1. Kontrak adapter. Setiap provider (manual, doit, midtrans, ...)  */
/*    cukup mengimplementasikan interface ini.                         */
/* ------------------------------------------------------------------ */

export interface CreatePaymentInput {
  paymentId: string; // ID internal; bisa dipakai sebagai reference/idempotency key di provider
  orderNumber: string;
  amount: number; // rupiah
  method?: string; // "qris", "va_bni", ...
  customer: { email: string; phone?: string | null };
  expiresAt: Date;
  returnUrl: string;
}

export interface CreatePaymentResult {
  providerRef: string | null;
  amount: number; // bisa berbeda dari input (mis. manual transfer menambah kode unik)
  paymentUrl?: string;
  instructions?: Record<string, unknown>; // no. VA, QR string, rekening tujuan
}

export interface NormalizedPaymentEvent {
  eventId: string; // unik per event di sisi provider (dipakai untuk idempotensi)
  providerRef: string;
  type: string; // nama event asli provider, untuk audit
  /** null = event diterima & dicatat, tetapi tidak mengubah status apa pun. */
  status: PaymentStatus | null;
  amount?: number; // jumlah yang diterima, bila provider mengirimkannya
  raw: unknown;
}

export class WebhookVerificationError extends Error {}

export interface PaymentMethodOption {
  code: string;
  label: string;
}

export interface PaymentAdapter<Env = unknown> {
  readonly id: string;
  readonly displayName: string;
  /** Nama variabel/secret yang harus tersedia agar adapter bisa dipakai. */
  readonly configKeys?: readonly string[];
  /** Metode yang ditawarkan ke pembeli. Boleh kosong bila adapter tidak mendukung daftar. */
  listMethods?(env: Env): Promise<PaymentMethodOption[]>;
  createPayment(input: CreatePaymentInput, env: Env): Promise<CreatePaymentResult>;
  /** Wajib memverifikasi signature dan melempar WebhookVerificationError bila tidak valid. */
  parseWebhook(request: Request, env: Env): Promise<NormalizedPaymentEvent>;
  getStatus?(providerRef: string, env: Env): Promise<PaymentStatus>;
  cancel?(providerRef: string, env: Env): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* 2. Handler webhook idempoten.                                       */
/* ------------------------------------------------------------------ */

export type WebhookResult =
  | { status: "applied"; paymentId: string }
  | { status: "duplicate" }
  | { status: "ignored"; reason: string };

export async function handlePaymentWebhook<Env>(
  db: Db,
  adapter: PaymentAdapter<Env>,
  request: Request,
  env: Env,
  options: PaymentEventOptions = {},
): Promise<WebhookResult> {
  // 1) Verifikasi signature. Gagal => lempar error, route mengembalikan 401/400.
  const event = await adapter.parseWebhook(request, env);

  // 2) Catat event. Unique (provider, event_id) membuat pengiriman ulang tidak diproses dua kali.
  const [inserted] = await db
    .insert(paymentEvents)
    .values({
      id: crypto.randomUUID(),
      provider: adapter.id,
      eventId: event.eventId,
      type: event.type,
      payload: event.raw,
    })
    .onConflictDoNothing()
    .returning();

  const row =
    inserted ??
    (await db
      .select()
      .from(paymentEvents)
      .where(and(eq(paymentEvents.provider, adapter.id), eq(paymentEvents.eventId, event.eventId)))
      .get())!;

  // Claim the event first: only one delivery can process it, even if duplicates arrive together.
  const [claimedEvent] = await db
    .update(paymentEvents)
    .set({ processedAt: new Date(), outcome: "processing" })
    .where(and(eq(paymentEvents.id, row.id), isNull(paymentEvents.processedAt)))
    .returning({ id: paymentEvents.id });
  if (!claimedEvent) return { status: "duplicate" };

  const markProcessed = (outcome: string, paymentId?: string) =>
    db
      .update(paymentEvents)
      .set({ processedAt: new Date(), outcome, paymentId: paymentId ?? null })
      .where(eq(paymentEvents.id, row.id));

  // Event seperti webhook.test atau proof_uploaded hanya dicatat, tidak mengubah status.
  if (event.status === null) {
    await markProcessed(`ignored:${event.type}`);
    return { status: "ignored", reason: event.type };
  }

  // 3) Cari pembayaran.
  const payment = await db
    .select()
    .from(payments)
    .where(and(eq(payments.provider, adapter.id), eq(payments.providerRef, event.providerRef)))
    .get();

  if (!payment) {
    await markProcessed("ignored:unknown_payment");
    return { status: "ignored", reason: "unknown_payment" };
  }

  // 4) Pengaman: jumlah yang dibayar harus sama dengan tagihan.
  if (event.status === "paid" && event.amount !== undefined && event.amount !== payment.amount) {
    await markProcessed("ignored:amount_mismatch", payment.id);
    return { status: "ignored", reason: "amount_mismatch" };
  }

  // 5) Event yang tidak valid untuk status sekarang (mis. "expired" datang setelah "paid") diabaikan.
  if (!canTransitionPayment(payment.status, event.status)) {
    await markProcessed(`ignored:${payment.status}->${event.status}`, payment.id);
    return { status: "ignored", reason: "invalid_transition" };
  }

  const now = new Date();

  // Claim payment status before writing any side effect. The guard makes this safe
  // even when two different events for the same payment arrive at once.
  const [claimedPayment] = await db
    .update(payments)
    .set({
      status: event.status,
      paidAt: event.status === "paid" ? now : payment.paidAt,
      updatedAt: now,
    })
    .where(and(eq(payments.id, payment.id), eq(payments.status, payment.status)))
    .returning({ id: payments.id });
  if (!claimedPayment) {
    await markProcessed(`ignored:${payment.status}->${event.status}`, payment.id);
    return { status: "ignored", reason: "invalid_transition" };
  }

  type BatchItem = Parameters<Db["batch"]>[0][number];
  const statements: BatchItem[] = [];

  if (event.status === "paid") {
    const [claimedOrder] = await db
      .update(orders)
      .set({ status: "paid", updatedAt: now })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, "awaiting_payment")))
      .returning({ id: orders.id });
    if (!claimedOrder) {
      // The order was already settled elsewhere; undo our payment claim.
      await db
        .update(payments)
        .set({ status: payment.status, paidAt: payment.paidAt, updatedAt: new Date() })
        .where(and(eq(payments.id, payment.id), eq(payments.status, "paid")));
      await markProcessed("ignored:order_not_awaiting_payment", payment.id);
      return { status: "ignored", reason: "invalid_transition" };
    }
    statements.push(
      db.insert(orderEvents).values({
        id: crypto.randomUUID(),
        orderId: payment.orderId,
        fromStatus: "awaiting_payment",
        toStatus: "paid",
        actor: `webhook:${adapter.id}`,
        reason: event.type,
        createdAt: now,
      }) as BatchItem,
    );
  }

  statements.push(markProcessed("applied", payment.id) as BatchItem);
  await db.batch(statements as [BatchItem, ...BatchItem[]]);
  if (event.status === "paid" && options.notifyPaid) {
    try {
      await options.notifyPaid({ paymentId: payment.id, orderId: payment.orderId, amount: payment.amount });
    } catch (err) {
      console.error("webhook notification failed", err);
    }
  }
  return { status: "applied", paymentId: payment.id };
}

/* ------------------------------------------------------------------ */
/* 3. Catatan penerapan                                                */
/* ------------------------------------------------------------------ */
// - Adapter "manual": createPayment menambahkan kode unik ke amount dan mengembalikan rekening tujuan
//   di `instructions`. Tidak ada webhook; admin mengonfirmasi lewat endpoint yang memanggil
//   logika yang sama (payment pending -> paid, order awaiting_payment -> paid, tulis order_events).
// - Cron: cari orders awaiting_payment dengan expires_at < now, ubah ke cancelled
//   (cancelReason "payment_expired"), tandai payment "expired", dan kembalikan stok yang direservasi.
// - Route webhook: tangkap WebhookVerificationError -> 401. Selain itu balas 200 setelah event
//   tercatat, supaya provider tidak mengirim ulang tanpa henti.

/* ------------------------------------------------------------------ */
/* 4. Konfirmasi pembayaran (dipakai adapter manual oleh admin).        */
/*    Tidak spesifik provider: aturan transisi tetap di state-machine. */
/* ------------------------------------------------------------------ */

export class PaymentConfirmationError extends Error {
  constructor(
    public readonly code: "not_found" | "amount_mismatch" | "invalid_transition" | "stock_inconsistent",
    message: string,
  ) {
    super(message);
    this.name = "PaymentConfirmationError";
  }
}

export interface PaymentConfirmationResult {
  paymentId: string;
  orderId: string;
  amount: number;
  status: "paid";
}

export interface PaidNotificationInput {
  paymentId: string;
  orderId: string;
  amount: number;
}

export interface PaymentEventOptions {
  /** Dipanggil setelah status paid benar-benar terklaim. Core tidak tahu soal email. */
  notifyPaid?: (input: PaidNotificationInput) => Promise<void>;
}

export async function confirmPayment(
  db: Db,
  paymentId: string,
  amount: number,
  actor: string,
  note?: string,
  options: PaymentEventOptions = {},
): Promise<PaymentConfirmationResult> {
  const payment = await db.select().from(payments).where(eq(payments.id, paymentId)).get();
  if (!payment) throw new PaymentConfirmationError("not_found", "Pembayaran tidak ditemukan.");
  if (amount !== payment.amount) {
    throw new PaymentConfirmationError("amount_mismatch", "Jumlah diterima tidak sama dengan tagihan.");
  }
  if (!canTransitionPayment(payment.status, "paid")) {
    throw new PaymentConfirmationError("invalid_transition", `Pembayaran berstatus ${payment.status} tidak bisa dikonfirmasi.`);
  }

  const order = await db.select().from(orders).where(eq(orders.id, payment.orderId)).get();
  if (!order) throw new PaymentConfirmationError("not_found", "Pesanan tidak ditemukan.");
  if (!canTransitionOrder(order.status, "paid")) {
    throw new PaymentConfirmationError("invalid_transition", `Pesanan berstatus ${order.status} tidak bisa dibayar.`);
  }

  // Reservasi diubah jadi stok terpakai saat pembayaran dikonfirmasi.
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const quantities = new Map<string, number>();
  for (const item of items) {
    if (!item.variantId) continue;
    quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
  }
  const variantIds = [...quantities.keys()];
  if (variantIds.length) {
    const variants = await db
      .select({ id: productVariants.id, reserved: productVariants.reserved })
      .from(productVariants)
      .where(inArray(productVariants.id, variantIds));
    for (const variant of variants) {
      const needed = quantities.get(variant.id) ?? 0;
      if (variant.reserved < needed) {
        throw new PaymentConfirmationError("stock_inconsistent", `Reservasi ${variant.id} tidak mencukupi.`);
      }
    }
  }

  const now = new Date();

  // Claim both rows first. Only a caller that actually flipped a row writes side effects.
  const [claimedOrder] = await db
    .update(orders)
    .set({ status: "paid", updatedAt: now })
    .where(and(eq(orders.id, order.id), eq(orders.status, order.status)))
    .returning({ id: orders.id });
  if (!claimedOrder) {
    throw new PaymentConfirmationError("invalid_transition", "Pesanan sudah berubah saat konfirmasi.");
  }

  const [claimedPayment] = await db
    .update(payments)
    .set({ status: "paid", paidAt: now, updatedAt: now })
    .where(and(eq(payments.id, payment.id), eq(payments.status, payment.status)))
    .returning({ id: payments.id });
  if (!claimedPayment) {
    // Another writer (e.g. webhook) handled the payment; undo our order claim.
    await db
      .update(orders)
      .set({ status: "awaiting_payment", updatedAt: new Date() })
      .where(and(eq(orders.id, order.id), eq(orders.status, "paid")));
    throw new PaymentConfirmationError("invalid_transition", "Pembayaran sudah berubah saat konfirmasi.");
  }

  const statements = [
    db.insert(orderEvents).values({
      id: crypto.randomUUID(),
      orderId: order.id,
      fromStatus: "awaiting_payment",
      toStatus: "paid",
      actor,
      reason: note ?? "manual confirmation",
      createdAt: now,
    }),
    ...[...quantities].map(([variantId, quantity]) =>
      db
        .update(productVariants)
        .set({
          stock: sql`${productVariants.stock} - ${quantity}`,
          reserved: sql`${productVariants.reserved} - ${quantity}`,
        })
        .where(and(eq(productVariants.id, variantId), sql`${productVariants.reserved} >= ${quantity}`)),
    ),
  ];

  await db.batch(statements as unknown as [(typeof statements)[0], ...(typeof statements)[0][]]);
  if (options.notifyPaid) {
    try {
      await options.notifyPaid({ paymentId: payment.id, orderId: order.id, amount });
    } catch (err) {
      console.error("payment notification failed", err);
    }
  }
  return { paymentId: payment.id, orderId: order.id, amount, status: "paid" };
}
