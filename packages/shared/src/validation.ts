import { z } from "zod";

// Skema bersama: dipakai API untuk validasi, admin dan storefront untuk form.

export const rupiahSchema = z.number().int().nonnegative();

export const checkoutItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().positive().max(999),
});

export const checkoutSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(8).max(20).optional(),
  items: z.array(checkoutItemSchema).min(1),
  paymentProvider: z.string().min(1),
  paymentMethod: z.string().optional(),
  shippingProvider: z.string().min(1).optional(),
  shippingAddress: z
    .object({
      city: z.string().max(100).optional(),
      province: z.string().max(100).optional(),
      postalCode: z.string().max(10).optional(),
    })
    .optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

// Katalog: dipakai API untuk validasi dan admin untuk form.

export const productStatusSchema = z.enum(["draft", "active", "archived"]);

const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug hanya huruf kecil, angka, dan tanda hubung");

export const productInputSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: productStatusSchema.default("draft"),
  metadata: z.record(z.unknown()).optional(),
});

export const productUpdateSchema = productInputSchema.partial();

export const variantInputSchema = z.object({
  sku: z.string().min(1).max(100),
  name: z.string().min(1).max(200),
  price: rupiahSchema,
  stock: z.number().int().nonnegative().max(1_000_000),
  metadata: z.record(z.unknown()).optional(),
});

// `reserved` sengaja tidak bisa diisi klien: hanya reservasi checkout yang mengubahnya.
export const variantUpdateSchema = variantInputSchema.partial();

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdate = z.infer<typeof productUpdateSchema>;
export type VariantInput = z.infer<typeof variantInputSchema>;
export type VariantUpdate = z.infer<typeof variantUpdateSchema>;

// Konfirmasi pembayaran manual: admin memasukkan jumlah yang benar-benar diterima.
export const manualPaymentConfirmSchema = z.object({
  amount: rupiahSchema,
  note: z.string().max(500).optional(),
});

export type ManualPaymentConfirm = z.infer<typeof manualPaymentConfirmSchema>;

// Status pesanan: samakan dengan ORDER_STATUSES di @tokobase/db/schema.
export const orderStatusSchema = z.enum([
  "awaiting_payment",
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
  "refunded",
]);

export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
  reason: z.string().max(500).optional(),
});

export type OrderStatusUpdate = z.infer<typeof orderStatusUpdateSchema>;

// Pengaturan toko dari setup wizard.
export const storeSettingsSchema = z.object({
  storeName: z.string().min(1).max(120),
  currency: z.string().min(3).max(3).default("IDR"),
  paymentProvider: z.string().min(1).max(50).default("manual"),
  metadata: z.record(z.unknown()).optional(),
});

export type StoreSettingsInput = z.infer<typeof storeSettingsSchema>;
