import { Hono } from "hono";
import { createDb } from "@tokobase/db";
import { handlePaymentWebhook, WebhookVerificationError } from "@tokobase/core/payments";
import type { Env } from "../env";
import { paymentAdapters } from "../payments/registry";
import { sendPaymentPaid } from "../email/notifications";
import { dispatchEvent } from "../plugins/registry";

export const webhooks = new Hono<{ Bindings: Env }>();

webhooks.post("/:provider", async (c) => {
  const adapter = paymentAdapters[c.req.param("provider")];
  if (!adapter) return c.json({ error: "unknown_provider" }, 404);

  try {
    const result = await handlePaymentWebhook(createDb(c.env.DB), adapter, c.req.raw, c.env, {
      notifyPaid: async (input) => {
        await dispatchEvent(c.env, { type: "order.paid", orderId: input.orderId, amount: input.amount });
        await sendPaymentPaid(c.env, input.orderId, input.amount);
      },
    });
    return c.json(result, 200); // balas 200 agar provider tidak mengirim ulang tanpa henti
  } catch (err) {
    if (err instanceof WebhookVerificationError) return c.json({ error: "invalid_signature" }, 401);
    throw err;
  }
});
