import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import type { Env } from "../env";
import { readTheme } from "./theme-store";

export const setup = new Hono<{ Bindings: Env }>();

setup.get("/status", async (c) => {
  const [row] = await createDb(c.env.DB)
    .select({ id: schema.storeSettings.id, completedAt: schema.storeSettings.setupCompletedAt })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  return c.json({ completed: Boolean(row?.completedAt), hasSettings: Boolean(row) });
});

setup.get("/config", (c) =>
  c.json({
    manualBankConfigured: Boolean(
      c.env.MANUAL_BANK_NAME && c.env.MANUAL_ACCOUNT_NUMBER && c.env.MANUAL_ACCOUNT_HOLDER,
    ),
    doitConfigured: Boolean(c.env.DOIT_API_KEY),
    resendConfigured: Boolean(c.env.RESEND_API_KEY),
    shippingFlatRate: Number(c.env.SHIPPING_FLAT_RATE ?? 0),
    emailProvider: c.env.EMAIL_PROVIDER ?? "console",
  }),
);

setup.get("/theme", async (c) => c.json({ theme: await readTheme(c.env) }));

setup.get("/store", async (c) => {
  const [row] = await createDb(c.env.DB)
    .select({
      name: schema.storeSettings.storeName,
      currency: schema.storeSettings.currency,
    })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  return c.json({ store: { name: row?.name ?? "Toko Anda", currency: row?.currency ?? "IDR" } });
});
