import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import { storeSettingsSchema } from "@tokobase/shared";
import type { AuthSession } from "../auth";
import type { Env } from "../env";

export const adminSettings = new Hono<{ Bindings: Env; Variables: { session: AuthSession } }>();

adminSettings.get("/", async (c) => {
  const [row] = await createDb(c.env.DB).select().from(schema.storeSettings).where(eq(schema.storeSettings.id, "store")).limit(1);
  return c.json({
    settings: row ?? {
      id: "store",
      storeName: "Toko Anda",
      currency: "IDR",
      paymentProvider: "manual",
      setupCompletedAt: null,
      metadata: null,
    },
  });
});

adminSettings.get("/events", async (c) => {
  const [row] = await createDb(c.env.DB)
    .select({ metadata: schema.storeSettings.metadata })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  const raw = row?.metadata?.eventLog;
  return c.json({ events: Array.isArray(raw) ? raw : [] });
});

adminSettings.put("/", async (c) => {
  const parsed = storeSettingsSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  const now = new Date();
  const actor = c.get("session").user.id;
  const values = {
    id: "store",
    storeName: parsed.data.storeName,
    currency: parsed.data.currency,
    paymentProvider: parsed.data.paymentProvider,
    metadata: { ...(parsed.data.metadata ?? {}), updatedBy: actor },
    setupCompletedAt: now,
    updatedAt: now,
  };
  await createDb(c.env.DB)
    .insert(schema.storeSettings)
    .values({ ...values, createdAt: now })
    .onConflictDoUpdate({ target: schema.storeSettings.id, set: values });

  return c.json({ settings: values });
});
