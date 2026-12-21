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

// Gateway pembayaran yang aktif dipilih pemilik toko; kredensial tetap di env.
export const paymentGatewayConfigSchema = z.object({
  id: z.string().min(1).max(50),
  enabled: z.boolean(),
  order: z.number().int().nonnegative().max(50).default(0),
});

export const paymentGatewaysSchema = z.object({
  gateways: z.array(paymentGatewayConfigSchema).max(10),
});

export type PaymentGatewayConfig = z.infer<typeof paymentGatewayConfigSchema>;

// Tema storefront: daftar section berurutan, tiap section punya blok konten.
export const themeBlockTypeSchema = z.enum(["heading", "text", "button", "product"]);

export type ThemeBlockType = z.infer<typeof themeBlockTypeSchema>;
export type ThemeSectionType = z.infer<typeof themeSectionTypeSchema>;

export const themeBlockSchema = z.object({
  id: z.string().min(1),
  type: themeBlockTypeSchema,
  props: z.record(z.unknown()).default({}),
});

export const themeSectionTypeSchema = z.enum(["hero", "featured_products", "rich_text", "cta"]);

export const themeSectionSchema = z.object({
  id: z.string().min(1),
  type: themeSectionTypeSchema,
  settings: z.record(z.unknown()).default({}),
  blocks: z.array(themeBlockSchema).default([]),
});

export const themeSchema = z.object({
  sections: z.array(themeSectionSchema).max(50),
});

export type Theme = z.infer<typeof themeSchema>;
export type ThemeSection = z.infer<typeof themeSectionSchema>;
export type ThemeBlock = z.infer<typeof themeBlockSchema>;
