import { and, eq, lt, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@tokobase/db/schema";
import { orderEvents, orderItems, orders, payments, productVariants } from "@tokobase/db/schema";

type Db = DrizzleD1Database<typeof schema>;

export interface ExpiryResult {
  scanned: number;
  cancelled: number;
  releasedVariants: number;
}

export interface ExpiryOptions {
  onExpired?: (orderId: string) => Promise<void> | void;
}

/**
 * Cancel awaiting_payment orders past their deadline, mark payments expired, and release
 * reserved stock. Safe to run repeatedly: claiming the status uses a guarded UPDATE.
 */
export async function expireStaleOrders(
  db: Db,
  now: Date = new Date(),
  limit = 100,
  options: ExpiryOptions = {},
): Promise<ExpiryResult> {
  const stale = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "awaiting_payment"), lt(orders.expiresAt, now)))
    .limit(limit);

  let cancelled = 0;
  let releasedVariants = 0;

  for (const order of stale) {
    // Klaim dulu. Only one run can flip this row because of the status guard.
    const [claimed] = await db
      .update(orders)
      .set({ status: "cancelled", cancelReason: "payment_expired", updatedAt: now })
      .where(
        and(
          eq(orders.id, order.id),
          eq(orders.status, "awaiting_payment"),
          lt(orders.expiresAt, now),
        ),
      )
      .returning({ id: orders.id });

    if (!claimed) continue; // sudah diproses run lain, atau dibayar tepat sebelum ini

    const pendingPayments = await db
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.orderId, order.id), eq(payments.status, "pending")));

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    const quantities = new Map<string, number>();
    for (const item of items) {
      if (!item.variantId) continue;
      quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
    }

    const statements = [
      ...pendingPayments.map((payment) =>
        db
          .update(payments)
          .set({ status: "expired", updatedAt: now })
          .where(and(eq(payments.id, payment.id), eq(payments.status, "pending"))),
      ),
      db.insert(orderEvents).values({
        id: crypto.randomUUID(),
        orderId: order.id,
        fromStatus: "awaiting_payment",
        toStatus: "cancelled",
        actor: "system",
        reason: "payment_expired",
        createdAt: now,
      }),
      ...[...quantities].map(([variantId, quantity]) =>
        db
          .update(productVariants)
          .set({ reserved: sql`${productVariants.reserved} - ${quantity}` })
          .where(
            and(
              eq(productVariants.id, variantId),
              sql`${productVariants.reserved} >= ${quantity}`,
            ),
          ),
      ),
    ];

    await db.batch(statements as unknown as [(typeof statements)[0], ...(typeof statements)[0][]]);
    if (options.onExpired) {
      try {
        await options.onExpired(order.id);
      } catch (error) {
        console.error(`[expiry] plugin hook failed for ${order.id}`, error);
      }
    }
    cancelled++;
    releasedVariants += quantities.size;
  }

  return { scanned: stale.length, cancelled, releasedVariants };
}
