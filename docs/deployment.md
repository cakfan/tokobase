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

## Tombol Deploy to Cloudflare

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cakfan/tokobase)

Tombol itu menyiapkan repositori di akun Cloudflare Anda. Cloudflare **belum mendukung monorepo penuh**, jadi tombol tersebut belum bisa men-deploy ketiga Worker sekaligus dan tidak menggantikan langkah di bawah ini. Setelah template per-aplikasi tersedia, bagian ini akan disederhanakan.

## Deploy dengan satu perintah

Siapkan sumber daya dan rahasia dulu, lalu jalankan `bun run deploy` dari root:

```bash
bunx wrangler login
bunx wrangler d1 create tokobase               # salin database_id ke apps/api/wrangler.jsonc
bunx wrangler r2 bucket create tokobase-media   # penyimpanan gambar produk
cd apps/api && bunx wrangler secret put BETTER_AUTH_SECRET && cd ../..
bun run deploy
```

`bun run deploy` menjalankan build, migrasi D1 remote, lalu deploy api → admin → storefront.

Rahasia provider pembayaran dan autentikasi: `bunx wrangler secret put <NAMA>` di `apps/api`. Yang wajib untuk auth: `BETTER_AUTH_SECRET` dan `BETTER_AUTH_URL` (URL publik Worker API). Set juga `ADMIN_ORIGINS` ke origin SPA admin. Lihat [authentication.md](authentication.md).

Untuk pembayaran manual, isi `MANUAL_BANK_NAME`, `MANUAL_ACCOUNT_NUMBER`, dan `MANUAL_ACCOUNT_HOLDER` dengan rekening pemilik toko lewat `wrangler secret put` (atau vars). Tanpa itu, checkout dengan provider `manual` ditolak. Lihat [payments.md](payments.md).

Gateway aktif dipilih di tab **Gateway** pada admin. Untuk doit.id isi `DOIT_API_KEY` + `DOIT_WEBHOOK_SECRET`; untuk Midtrans isi `MIDTRANS_SERVER_KEY` (dan `MIDTRANS_MODE=production` saat live). Kredensial lewat `wrangler secret put`.

Ongkos kirim diatur lewat `SHIPPING_FLAT_RATE` dan `SHIPPING_FREE_THRESHOLD` (integer rupiah). Untuk email produksi, set `EMAIL_PROVIDER=resend` beserta `RESEND_API_KEY` dan `EMAIL_FROM`; tanpa itu email hanya dicetak di log Worker. Lihat [shipping-email.md](shipping-email.md).

**Sebelum produksi:** set `EMAIL_PROVIDER=resend` beserta kredensialnya. Tanpa itu email (termasuk tautan reset kata sandi) hanya dicetak di log Worker.

Setelah deploy, buka admin dan selesaikan **setup wizard** (nama toko, provider pembayaran, ringkasan konfigurasi). Status setup bisa dicek di `GET /api/v1/setup/status`.

## Rencana

- Template per-aplikasi agar tombol **Deploy to Cloudflare** benar-benar bisa men-deploy monorepo.
- Domain kustom dan CORS: sesuaikan `cors()` di `apps/api/src/index.ts` agar hanya mengizinkan origin admin/storefront milik toko.
