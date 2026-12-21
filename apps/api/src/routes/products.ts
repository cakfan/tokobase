import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import type { Env } from "../env";
import { withVariants } from "./catalog-helpers";

export const products = new Hono<{ Bindings: Env }>();

// Katalog publik: hanya produk aktif yang boleh dibaca pembeli.
products.get("/", async (c) => {
  const db = createDb(c.env.DB);
  const rows = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.status, "active"))
    .orderBy(desc(schema.products.createdAt))
    .limit(100);
  return c.json({ products: await withVariants(db, rows) });
});

products.get("/:slug", async (c) => {
  const db = createDb(c.env.DB);
  const [row] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.slug, c.req.param("slug")))
    .limit(1);
  if (!row || row.status !== "active") return c.json({ error: "not_found" }, 404);
  const [result] = await withVariants(db, [row]);
  return c.json({ product: result });
});
