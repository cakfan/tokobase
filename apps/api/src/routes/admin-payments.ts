import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import { confirmPayment, PaymentConfirmationError } from "@tokobase/core/payments";
import { manualPaymentConfirmSchema } from "@tokobase/shared";
import type { AuthSession } from "../auth";
import type { Env } from "../env";
import { sendPaymentPaid } from "../email/notifications";
import { dispatchEvent } from "../plugins/registry";

export const adminPayments = new Hono<{ Bindings: Env; Variables: { session: AuthSession } }>();

adminPayments.get("/", async (c) => {
  const rows = await createDb(c.env.DB)
    .select({
      id: schema.payments.id,
      orderId: schema.payments.orderId,
      orderNumber: schema.orders.number,
      customerEmail: schema.orders.customerEmail,
      provider: schema.payments.provider,
      method: schema.payments.method,
      amount: schema.payments.amount,
      status: schema.payments.status,
      createdAt: schema.payments.createdAt,
    })
    .from(schema.payments)
    .innerJoin(schema.orders, eq(schema.payments.orderId, schema.orders.id))
    .where(eq(schema.payments.status, "pending"))
    .orderBy(desc(schema.payments.createdAt))
    .limit(100);
  return c.json({ payments: rows });
});

adminPayments.post("/:id/confirm", async (c) => {
  const parsed = manualPaymentConfirmSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  try {
    const actor = `admin:${c.get("session").user.id}`;
    const result = await confirmPayment(
      createDb(c.env.DB),
      c.req.param("id"),
      parsed.data.amount,
      actor,
      parsed.data.note,
      {
        notifyPaid: async (input) => {
          await dispatchEvent(c.env, { type: "order.paid", orderId: input.orderId, amount: input.amount });
          await sendPaymentPaid(c.env, input.orderId, input.amount);
        },
      },
    );
    return c.json(result);
  } catch (err) {
    if (err instanceof PaymentConfirmationError) {
      const status = err.code === "not_found" ? 404 : 409;
      return c.json({ error: err.code, message: err.message }, status);
    }
    throw err;
  }
});
