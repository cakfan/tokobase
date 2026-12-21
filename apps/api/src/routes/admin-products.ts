import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import {
  productInputSchema,
  productStatusSchema,
  productUpdateSchema,
  variantInputSchema,
  variantUpdateSchema,
} from "@tokobase/shared";
import type { Env } from "../env";
import { withVariants } from "./catalog-helpers";
import { dispatchEvent } from "../plugins/registry";

export const adminProducts = new Hono<{ Bindings: Env }>();

function cleanPatch<T extends Record<string, unknown>>(input: T): T {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) as T;
}

adminProducts.get("/", async (c) => {
  const db = createDb(c.env.DB);
  const status = productStatusSchema.safeParse(c.req.query("status"));
  const query = db.select().from(schema.products);
  const rows = status.success
    ? await query.where(eq(schema.products.status, status.data)).orderBy(desc(schema.products.createdAt)).limit(100)
    : await query.orderBy(desc(schema.products.createdAt)).limit(100);
  return c.json({ products: await withVariants(db, rows) });
});

adminProducts.get("/:id", async (c) => {
  const db = createDb(c.env.DB);
  const [row] = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).limit(1);
  if (!row) return c.json({ error: "not_found" }, 404);
  const [result] = await withVariants(db, [row]);
  return c.json({ product: result });
});

adminProducts.post("/", async (c) => {
  const parsed = productInputSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  const db = createDb(c.env.DB);
  const [existing] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.slug, parsed.data.slug)).limit(1);
  if (existing) return c.json({ error: "slug_taken" }, 409);

  const now = new Date();
  const id = crypto.randomUUID();
  await db.insert(schema.products).values({
    id,
    slug: parsed.data.slug,
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    status: parsed.data.status,
    metadata: parsed.data.metadata ?? null,
    createdAt: now,
    updatedAt: now,
  });
  const [created] = await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1);
  if (!created) return c.json({ error: "internal_error" }, 500);
  await dispatchEvent(c.env, { type: "product.created", productId: id, slug: created.slug });
  return c.json({ product: { ...created, variants: [] } }, 201);
});

adminProducts.patch("/:id", async (c) => {
  const parsed = productUpdateSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  const db = createDb(c.env.DB);
  const id = c.req.param("id");
  const [existing] = await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1);
  if (!existing) return c.json({ error: "not_found" }, 404);

  if (parsed.data.slug && parsed.data.slug !== existing.slug) {
    const [taken] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.slug, parsed.data.slug)).limit(1);
    if (taken) return c.json({ error: "slug_taken" }, 409);
  }

  const patch = { ...cleanPatch(parsed.data), updatedAt: new Date() };
  await db.update(schema.products).set(patch).where(eq(schema.products.id, id));
  const [updated] = await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1);
  if (!updated) return c.json({ error: "internal_error" }, 500);
  const [result] = await withVariants(db, [updated]);
  if (!result) return c.json({ error: "internal_error" }, 500);
  await dispatchEvent(c.env, { type: "product.updated", productId: id, slug: result.slug });
  return c.json({ product: result });
});

adminProducts.delete("/:id", async (c) => {
  const db = createDb(c.env.DB);
  const id = c.req.param("id");
  const [existing] = await db.select({ id: schema.products.id, slug: schema.products.slug }).from(schema.products).where(eq(schema.products.id, id)).limit(1);
  if (!existing) return c.json({ error: "not_found" }, 404);
  // Varian ikut terhapus (cascade); order_items.variant_id di-set null.
  await db.delete(schema.products).where(eq(schema.products.id, id));
  await dispatchEvent(c.env, { type: "product.deleted", productId: id, slug: existing.slug });
  return c.body(null, 204);
});

adminProducts.post("/:productId/variants", async (c) => {
  const parsed = variantInputSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  const db = createDb(c.env.DB);
  const productId = c.req.param("productId");
  const [product] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.id, productId)).limit(1);
  if (!product) return c.json({ error: "product_not_found" }, 404);

  const [taken] = await db.select({ id: schema.productVariants.id }).from(schema.productVariants).where(eq(schema.productVariants.sku, parsed.data.sku)).limit(1);
  if (taken) return c.json({ error: "sku_taken" }, 409);

  const id = crypto.randomUUID();
  await db.insert(schema.productVariants).values({
    id,
    productId,
    sku: parsed.data.sku,
    name: parsed.data.name,
    price: parsed.data.price,
    stock: parsed.data.stock,
    reserved: 0,
    metadata: parsed.data.metadata ?? null,
  });
  const [created] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, id)).limit(1);
  if (!created) return c.json({ error: "internal_error" }, 500);
  return c.json({ variant: created }, 201);
});

adminProducts.patch("/variants/:id", async (c) => {
  const parsed = variantUpdateSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  const db = createDb(c.env.DB);
  const id = c.req.param("id");
  const [existing] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, id)).limit(1);
  if (!existing) return c.json({ error: "not_found" }, 404);

  if (parsed.data.sku && parsed.data.sku !== existing.sku) {
    const [taken] = await db.select({ id: schema.productVariants.id }).from(schema.productVariants).where(eq(schema.productVariants.sku, parsed.data.sku)).limit(1);
    if (taken) return c.json({ error: "sku_taken" }, 409);
  }

  await db.update(schema.productVariants).set(cleanPatch(parsed.data)).where(eq(schema.productVariants.id, id));
  const [updated] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, id)).limit(1);
  if (!updated) return c.json({ error: "internal_error" }, 500);
  return c.json({ variant: updated });
});

adminProducts.delete("/variants/:id", async (c) => {
  const db = createDb(c.env.DB);
  const id = c.req.param("id");
  const [existing] = await db.select({ id: schema.productVariants.id }).from(schema.productVariants).where(eq(schema.productVariants.id, id)).limit(1);
  if (!existing) return c.json({ error: "not_found" }, 404);
  await db.delete(schema.productVariants).where(eq(schema.productVariants.id, id));
  return c.body(null, 204);
});
