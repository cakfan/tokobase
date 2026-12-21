import { inArray } from "drizzle-orm";
import { schema, type Db } from "@tokobase/db";

type ProductRow = typeof schema.products.$inferSelect;

/** Ambil semua varian dalam satu query, lalu petakan ke produk (bukan N+1). */
export async function withVariants(db: Db, rows: ProductRow[]) {
  const ids = rows.map((row) => row.id);
  const variants = ids.length
    ? await db.select().from(schema.productVariants).where(inArray(schema.productVariants.productId, ids))
    : [];
  return rows.map((row) => ({
    ...row,
    variants: variants.filter((variant) => variant.productId === row.id),
  }));
}
