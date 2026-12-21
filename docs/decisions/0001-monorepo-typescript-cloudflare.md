# 0001. Monorepo TypeScript di Cloudflare

- Status: diterima
- Tanggal: 2026-12-20

## Konteks

Tujuan: toko online open source yang lengkap, admin dan storefront terpisah, bisa di-customize, dan bisa berjalan di free tier Cloudflare.

## Keputusan

- **TypeScript di semua lapisan**, monorepo **Bun workspaces + Turborepo**. Satu bahasa memudahkan berbagi skema/tipe dan kontribusi.
- **API:** Hono di Workers. **Database:** D1 + Drizzle. **File:** R2. **Cache:** KV.
- **Admin:** React + Vite (SPA). **Storefront:** Astro SSR di Workers.
- Paket internal diekspor sebagai source TS (tanpa build step).
- **Bahasa:** kode dan commit dalam bahasa Inggris; dokumentasi dan teks UI dalam bahasa Indonesia, karena sasaran awal adalah UMKM Indonesia. Bisa ditinjau ulang bila kontributor internasional bertambah.

- **Package manager: Bun** (diputuskan 2026-12-21, sebelumnya pnpm). Gunakan `bun install` dan `bun run`; commit `bun.lock`. Jangan memakai pnpm atau npm di repo ini. Node 20+ tetap dibutuhkan karena Wrangler dan Astro berjalan di Node.

## Konsekuensi

- Tidak bisa memakai framework PHP/Go/Rust biasa karena runtime Workers.
- Terikat pada batasan free tier (CPU per request, kuota D1); desain harus hemat.
- Risiko lock-in Cloudflare dikurangi dengan Drizzle dan lapisan akses storage tersendiri.
