import { Hono } from "hono";
import { paymentGatewaysSchema } from "@tokobase/shared";
import type { AuthSession } from "../auth";
import type { Env } from "../env";
import { gatewayViews, writeGatewayConfigs } from "../payments/active";
import { dispatchEvent } from "../plugins/registry";

export const adminGateways = new Hono<{ Bindings: Env; Variables: { session: AuthSession } }>();

adminGateways.get("/", async (c) => c.json({ gateways: await gatewayViews(c.env) }));

adminGateways.put("/", async (c) => {
  const parsed = paymentGatewaysSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  await writeGatewayConfigs(c.env, parsed.data.gateways);
  await dispatchEvent(c.env, {
    type: "payment.gateway.changed",
    gatewayIds: parsed.data.gateways.filter((item) => item.enabled).map((item) => item.id),
  });
  return c.json({ gateways: await gatewayViews(c.env) });
});
