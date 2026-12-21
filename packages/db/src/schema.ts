import { relations, sql } from "drizzle-orm";
import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";

// Konvensi:
// - ID: text (ULID/UUID dibuat di aplikasi, bukan autoincrement) agar aman dipindah ke DB lain.
// - Uang: integer rupiah (tanpa desimal). Jangan pernah float.
// - Waktu: integer epoch milidetik, dipetakan ke Date oleh Drizzle.
// - Kolom "metadata" JSON untuk data tambahan dari plugin, supaya skema inti tetap kecil.

const ts = (name: string) => integer(name, { mode: "timestamp_ms" });

export const ORDER_STATUSES = [
  "awaiting_payment",
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "expired",
  "cancelled",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status", { enum: ["draft", "active", "archived"] }).notNull().default("draft"),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
});

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(), // mis. "Merah / L"
    price: integer("price").notNull(), // rupiah
    stock: integer("stock").notNull().default(0), // stok fisik
    reserved: integer("reserved").notNull().default(0), // ditahan oleh pesanan yang belum dibayar
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    number: text("number").notNull().unique(), // nomor yang dibaca manusia, mis. INV-20261220-0001
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("awaiting_payment"),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone"),
    shippingAddress: text("shipping_address", { mode: "json" }).$type<Record<string, unknown>>(),
    currency: text("currency").notNull().default("IDR"),
    subtotal: integer("subtotal").notNull(),
    shippingCost: integer("shipping_cost").notNull().default(0),
    discountTotal: integer("discount_total").notNull().default(0),
    total: integer("total").notNull(), // = subtotal + shippingCost - discountTotal, dihitung di server
    note: text("note"),
    cancelReason: text("cancel_reason"),
    expiresAt: ts("expires_at"), // batas bayar; setelah ini cron membatalkan dan mengembalikan stok
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
    updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_expires_idx").on(t.expiresAt),
    index("orders_email_idx").on(t.customerEmail),
  ],
);

// Snapshot: nama dan harga disalin saat checkout, supaya perubahan produk tidak mengubah pesanan lama.
export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    variantId: text("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

// Satu pesanan bisa punya beberapa percobaan bayar (kedaluwarsa lalu bayar ulang, ganti metode).
export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // id adapter: "manual", "doit", "midtrans", ...
    providerRef: text("provider_ref"), // ID transaksi di sisi provider
    method: text("method"), // "qris", "va_bni", "bank_transfer", ...
    amount: integer("amount").notNull(), // jumlah yang harus dibayar, termasuk kode unik bila ada
    status: text("status", { enum: PAYMENT_STATUSES }).notNull().default("pending"),
    paymentUrl: text("payment_url"), // halaman bayar milik provider
    instructions: text("instructions", { mode: "json" }).$type<Record<string, unknown>>(), // no. VA, QR string, rekening tujuan
    expiresAt: ts("expires_at"),
    paidAt: ts("paid_at"),
    createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
    updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
  },
  (t) => [
    index("payments_order_idx").on(t.orderId),
    uniqueIndex("payments_provider_ref_uq").on(t.provider, t.providerRef),
  ],
);

// Setiap webhook yang masuk dicatat. Unique (provider, event_id) menjamin pemrosesan idempoten.
export const paymentEvents = sqliteTable(
  "payment_events",
  {
    id: text("id").primaryKey(),
    provider: text("provider").notNull(),
    eventId: text("event_id").notNull(),
    paymentId: text("payment_id").references(() => payments.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    payload: text("payload", { mode: "json" }).$type<unknown>(),
    outcome: text("outcome"), // "applied" | "ignored:<alasan>" setelah diproses
    receivedAt: ts("received_at").notNull().$defaultFn(() => new Date()),
    processedAt: ts("processed_at"),
  },
  (t) => [uniqueIndex("payment_events_uq").on(t.provider, t.eventId)],
);

// Audit log perubahan status pesanan: siapa, kapan, kenapa.
export const orderEvents = sqliteTable(
  "order_events",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    actor: text("actor").notNull(), // "system", "webhook:doit", "admin:<userId>", "customer"
    reason: text("reason"),
    createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

// --- Autentikasi admin (Better Auth) ---------------------------------------
// Skema ini dihasilkan oleh `bunx auth@latest generate` lalu disatukan ke sini
// supaya seluruh tabel D1 dikelola oleh satu rangkaian migrasi Drizzle.
// Jangan mengubah nama kolom tanpa menyamakan konfigurasi `schema` di auth.ts.

const nowSql = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: ts("created_at").notNull().default(nowSql),
  updatedAt: ts("updated_at").notNull().default(nowSql).$onUpdate(() => new Date()),
  // Kolom plugin admin: role, ban; plugin twoFactor: twoFactorEnabled.
  role: text("role"),
  banned: integer("banned", { mode: "boolean" }).default(false),
  banReason: text("ban_reason"),
  banExpires: ts("ban_expires"),
  twoFactorEnabled: integer("two_factor_enabled", { mode: "boolean" }).default(false),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: ts("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: ts("created_at").notNull().default(nowSql),
    updatedAt: ts("updated_at").notNull().default(nowSql).$onUpdate(() => new Date()),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [index("session_userId_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: ts("access_token_expires_at"),
    refreshTokenExpiresAt: ts("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: ts("created_at").notNull().default(nowSql),
    updatedAt: ts("updated_at").notNull().default(nowSql).$onUpdate(() => new Date()),
  },
  (t) => [index("account_userId_idx").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: ts("expires_at").notNull(),
    createdAt: ts("created_at").notNull().default(nowSql),
    updatedAt: ts("updated_at").notNull().default(nowSql).$onUpdate(() => new Date()),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// 1.7 menyimpan status verifikasi dan percobaan gagal di tabel two_factor.
export const twoFactor = sqliteTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: integer("verified", { mode: "boolean" }).default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: ts("locked_until"),
  },
  (t) => [index("twoFactor_secret_idx").on(t.secret), index("twoFactor_userId_idx").on(t.userId)],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  twoFactors: many(twoFactor),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const twoFactorRelations = relations(twoFactor, ({ one }) => ({
  user: one(user, { fields: [twoFactor.userId], references: [user.id] }),
}));

// Pengaturan toko: satu baris dengan id tetap "store". Rahasia tetap di env/secret.
export const storeSettings = sqliteTable("store_settings", {
  id: text("id").primaryKey(),
  storeName: text("store_name").notNull(),
  currency: text("currency").notNull().default("IDR"),
  paymentProvider: text("payment_provider").notNull().default("manual"),
  setupCompletedAt: ts("setup_completed_at"),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  createdAt: ts("created_at").notNull().default(nowSql),
  updatedAt: ts("updated_at").notNull().default(nowSql).$onUpdate(() => new Date()),
});
