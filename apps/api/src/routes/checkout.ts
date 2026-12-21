import { Hono } from "hono";
import { createDb } from "@tokobase/db";
import { CheckoutError, createCheckout } from "@tokobase/core/checkout";
import { checkoutSchema } from "@tokobase/shared";
import type { Env } from "../env";

export const checkout = new Hono<{ Bindings: Env }>();

checkout.post("/", async (c) => {
  const parsed = checkoutSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  try {
    const result = await createCheckout(createDb(c.env.DB), parsed.data);
    return c.json(result, 201);
  } catch (err) {
    if (err instanceof CheckoutError) {
      const status = err.code === "out_of_stock" ? 409 : err.code === "variant_not_found" ? 404 : 400;
      return c.json({ error: err.code, message: err.message }, status);
    }
    throw err;
  }
});
