# Deployment ke Cloudflare

Status: **belum diuji deploy sungguhan.** Konfigurasi `wrangler.jsonc` di `apps/admin` dan `apps/storefront` ditulis berdasarkan perilaku build saat ini dan harus diverifikasi dengan dokumentasi Cloudflare/Astro terbaru pada deploy pertama.

## Sumber daya yang dibutuhkan

| Sumber daya | Dipakai oleh | Status |
|---|---|---|
| D1 database `tokobase` | api | wajib |
| R2 bucket `tokobase-media` | api (gambar produk) | wajib |
| KV `CACHE` | api (cache katalog) | rencana |
| KV `SESSION` | storefront | diminta adapter Astro Cloudflare; tambahkan atau nonaktifkan sesi |
| Cron Trigger | api (pesanan kedaluwarsa) | wajib |

## Langkah manual (sementara, sebelum ada tombol "Deploy to Cloudflare")

```bash
bunx wrangler login
bunx wrangler d1 create tokobase               # salin database_id ke apps/api/wrangler.jsonc
bunx wrangler r2 bucket create tokobase-media   # penyimpanan gambar produk
bun run --filter @tokobase/api db:migrate:remote   # terapkan migrasi
bun run --filter @tokobase/api deploy
bun run --filter @tokobase/admin build && (cd apps/admin && bunx wrangler deploy)
bun run --filter @tokobase/storefront build && (cd apps/storefront && bunx wrangler deploy)
```

Rahasia provider pembayaran dan autentikasi: `bunx wrangler secret put <NAMA>` di `apps/api`. Yang wajib untuk auth: `BETTER_AUTH_SECRET` dan `BETTER_AUTH_URL` (URL publik Worker API). Set juga `ADMIN_ORIGINS` ke origin SPA admin. Lihat [authentication.md](authentication.md).

Untuk pembayaran manual, isi `MANUAL_BANK_NAME`, `MANUAL_ACCOUNT_NUMBER`, dan `MANUAL_ACCOUNT_HOLDER` dengan rekening pemilik toko lewat `wrangler secret put` (atau vars). Tanpa itu, checkout dengan provider `manual` ditolak. Lihat [payments.md](payments.md).

Ongkos kirim diatur lewat `SHIPPING_FLAT_RATE` dan `SHIPPING_FREE_THRESHOLD` (integer rupiah). Untuk email produksi, set `EMAIL_PROVIDER=resend` beserta `RESEND_API_KEY` dan `EMAIL_FROM`; tanpa itu email hanya dicetak di log Worker. Lihat [shipping-email.md](shipping-email.md).

**Belum aman untuk produksi:** pengiriman email reset masih berupa log di Worker. Pasang penyedia email sebelum menerima pengguna sungguhan.

## Rencana

- Tombol **Deploy to Cloudflare** yang menyiapkan Worker, D1, R2, KV dari repo.
- **Setup wizard** saat pertama kali dibuka: nama toko, akun admin, mata uang, provider pembayaran, lalu menjalankan migrasi dan mengisi data awal.
- Domain kustom dan CORS: sesuaikan `cors()` di `apps/api/src/index.ts` agar hanya mengizinkan origin admin/storefront milik toko.
