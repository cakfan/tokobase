import { Hono } from "hono";
import { createDb, schema } from "@tokobase/db";
import type { Env } from "../env";

export const authStatus = new Hono<{ Bindings: Env }>();

// Dipakai UI admin untuk menyembunyikan formulir daftar bila akun pertama sudah ada.
authStatus.get("/status", async (c) => {
  const rows = await createDb(c.env.DB)
    .select({ id: schema.user.id })
    .from(schema.user)
    .limit(1);
  return c.json({ signUpOpen: rows.length === 0 });
});
