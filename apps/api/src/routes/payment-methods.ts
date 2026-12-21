import { Hono } from "hono";
import { activeAdapters } from "../payments/active";
import type { Env } from "../env";

export const paymentMethods = new Hono<{ Bindings: Env }>();

paymentMethods.get("/", async (c) => {
  const adapters = await activeAdapters(c.env);
  const groups = await Promise.all(
    adapters.map(async (adapter) => ({
      provider: adapter.id,
      label: adapter.displayName,
      methods: adapter.listMethods
        ? await adapter.listMethods(c.env)
        : [{ code: "default", label: "Metode pembayaran" }],
    })),
  );
  return c.json({ methods: groups });
});
