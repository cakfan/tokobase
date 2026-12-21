import { Hono } from "hono";
import { createDb } from "@tokobase/db";
import { CheckoutError, createCheckout } from "@tokobase/core/checkout";
import { checkoutSchema } from "@tokobase/shared";
import type { Env } from "../env";
import { paymentAdapters } from "../payments/registry";
import { isProviderEnabled } from "../payments/active";
import { shippingAdapters } from "../shipping/registry";
import { sendOrderCreated } from "../email/notifications";
import { dispatchEvent } from "../plugins/registry";

export const checkout = new Hono<{ Bindings: Env }>();

checkout.post("/", async (c) => {
  const parsed = checkoutSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  const providerId = parsed.data.paymentProvider;
  const adapter = paymentAdapters[providerId];
  if (!adapter || !(await isProviderEnabled(c.env, providerId))) {
    return c.json({ error: "provider_not_enabled" }, 400);
  }

  const shipping = shippingAdapters[parsed.data.shippingProvider ?? "flat"];
  if (!shipping) return c.json({ error: "unknown_shipping_provider" }, 400);

  try {
    const result = await createCheckout(createDb(c.env.DB), parsed.data, {
      returnUrl: new URL("/", c.req.url).toString(),
      quoteShipping: (input) => shipping.quote(input, c.env),
      preparePayment: async (input) => {
        const payment = await adapter.createPayment(input, c.env);
        return {
          amount: payment.amount,
          providerRef: payment.providerRef,
          paymentUrl: payment.paymentUrl,
          instructions: payment.instructions,
        };
      },
    });

    await dispatchEvent(c.env, {
      type: "order.created",
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      total: result.total,
      customerEmail: result.customerEmail,
    });
    try {
      await sendOrderCreated(c.env, result);
    } catch (err) {
      console.error("checkout: notification failed", err);
    }
    return c.json(result, 201);
  } catch (err) {
    if (err instanceof CheckoutError) {
      const status =
        err.code === "out_of_stock"
          ? 409
          : err.code === "variant_not_found"
            ? 404
            : err.code === "shipping_failed" || err.code === "payment_failed"
              ? 502
              : 400;
      return c.json({ error: err.code, message: err.message }, status);
    }
    throw err;
  }
});
