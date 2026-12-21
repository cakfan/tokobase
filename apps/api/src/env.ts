export interface Env {
  DB: D1Database;
  // Gambar produk. Buat bucket `tokobase-media` sebelum deploy (lihat docs/deployment.md).
  BUCKET: R2Bucket;
  // CACHE: KVNamespace;

  // Rahasia autentikasi (diisi lewat `wrangler secret put` / .dev.vars):
  // BETTER_AUTH_SECRET: minimal 32 karakter, jangan di-commit.
  BETTER_AUTH_SECRET: string;
  // URL publik Worker, mis. http://localhost:8787 saat dev.
  BETTER_AUTH_URL: string;
  // Asal SPA admin yang diizinkan (CORS + trustedOrigins), pisahkan dengan koma.
  ADMIN_ORIGINS?: string;
  // Asal storefront pembeli yang diizinkan CORS, pisahkan dengan koma.
  STOREFRONT_ORIGINS?: string;
  // Rekening tujuan pembayaran manual (per toko, diisi lewat vars/secret):
  MANUAL_BANK_NAME?: string;
  MANUAL_ACCOUNT_NUMBER?: string;
  MANUAL_ACCOUNT_HOLDER?: string;
  // Rahasia provider pembayaran lain (diisi lewat `wrangler secret put` / .dev.vars):
  // DOIT_API_KEY: string;
  // DOIT_WEBHOOK_SECRET: string;
}
