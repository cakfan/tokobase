import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@tokobase/db/schema";
import { orderEvents, orders, payments, type OrderStatus } from "@tokobase/db/schema";
import { canTransitionOrder, canTransitionPayment } from "./state-machine";

type Db = DrizzleD1Database<typeof schema>;

export class OrderTransitionError extends Error {
  constructor(
    public readonly code: "not_found" | "invalid_transition",
    message: string,
  ) {
    super(message);
    this.name = "OrderTransitionError";
  }
}

export interface OrderTransitionResult {
  orderId: string;
  from: OrderStatus;
  to: OrderStatus;
}

/** Ubah status pesanan hanya lewat state-machine, dengan guard dan audit event. */
export async function transitionOrder(
  db: Db,
  orderId: string,
  to: OrderStatus,
  actor: string,
  reason?: string,
): Promise<OrderTransitionResult> {
  const order = await db.select().from(orders).where(eq(orders.id, orderId)).get();
  if (!order) throw new OrderTransitionError("not_found", "Pesanan tidak ditemukan.");
  if (!canTransitionOrder(order.status, to)) {
    throw new OrderTransitionError(
      "invalid_transition",
      `Transisi ${order.status} -> ${to} tidak diizinkan.`,
    );
  }

  const now = new Date();

  // Claim the row first: only one concurrent caller can flip this status.
  const [claimed] = await db
    .update(orders)
    .set({
      status: to,
      updatedAt: now,
      ...(to === "cancelled" && reason ? { cancelReason: reason } : {}),
    })
    .where(and(eq(orders.id, order.id), eq(orders.status, order.status)))
    .returning({ id: orders.id });
  if (!claimed) {
    throw new OrderTransitionError("invalid_transition", "Status berubah saat transisi diproses.");
  }

  const statements = [
    db.insert(orderEvents).values({
      id: crypto.randomUUID(),
      orderId: order.id,
      fromStatus: order.status,
      toStatus: to,
      actor,
      reason: reason ?? "admin action",
      createdAt: now,
    }),
  ];

  // Refund juga menandai pembayaran terkait, bila transisinya diizinkan.
  if (to === "refunded") {
    const [payment] = await db
      .select()
      .from(payments)
      .where(eq(payments.orderId, order.id))
      .limit(1);
    if (payment && canTransitionPayment(payment.status, "refunded")) {
      statements.push(
        db
          .update(payments)
          .set({ status: "refunded", updatedAt: now })
          .where(and(eq(payments.id, payment.id), eq(payments.status, payment.status))) as never,
      );
    }
  }

  await db.batch(statements as unknown as [(typeof statements)[0], ...(typeof statements)[0][]]);
  return { orderId: order.id, from: order.status, to };
}
