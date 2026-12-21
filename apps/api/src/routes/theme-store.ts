import { eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import { defaultTheme, themeSchema, type Theme } from "@tokobase/shared";
import type { Env } from "../env";

/** Tema disimpan di metadata pengaturan toko, bukan di tabel baru. */
export async function readTheme(env: Env): Promise<Theme> {
  const [row] = await createDb(env.DB)
    .select({ metadata: schema.storeSettings.metadata })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  const parsed = themeSchema.safeParse(row?.metadata?.theme);
  return parsed.success ? parsed.data : defaultTheme();
}

export async function writeTheme(env: Env, theme: Theme): Promise<void> {
  const db = createDb(env.DB);
  const [row] = await db
    .select({ metadata: schema.storeSettings.metadata })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  const metadata = { ...(row?.metadata ?? {}), theme };
  const now = new Date();
  await db
    .insert(schema.storeSettings)
    .values({ id: "store", storeName: "Toko Anda", metadata, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: schema.storeSettings.id, set: { metadata, updatedAt: now } });
}
