<p align="center"><img src="brand/logo/tokobase-readme-banner.svg" alt="Tokobase" width="100%"></p>

# Tokobase

**Tokobase** adalah toko online / e-commerce open source yang lengkap, dengan **admin** dan **storefront** terpisah, dirancang untuk berjalan di **Cloudflare (free tier)**, mudah di-customize, dan bisa dipakai banyak orang (terutama UMKM Indonesia).

## Status

Tahap fondasi. Sudah ada: skema database, state machine pesanan/pembayaran, kontrak adapter pembayaran, handler webhook idempoten, dan kerangka tiga aplikasi. Belum ada fitur untuk pengguna akhir. Lihat [docs/roadmap.md](docs/roadmap.md).

## Struktur

```
apps/
  api/          Hono di Cloudflare Workers (REST API, webhook, cron)
  admin/        React + Vite (SPA) untuk pemilik toko
  storefront/   Astro SSR untuk pembeli
packages/
  db/           Skema Drizzle + migrasi D1
  core/         Logika domain: state machine, adapter & webhook pembayaran
  shared/       Validasi Zod, helper uang (dipakai semua aplikasi)
brand/          Logo, token desain, skrip pembuat aset
docs/           Dokumentasi (mulai dari docs/README.md)
```

## Mulai cepat

```bash
bun install
bun run db:migrate:local   # buat tabel di D1 lokal
bun run dev                # api :8787, admin :5173, storefront :4321
```

Detail lengkap: [docs/getting-started.md](docs/getting-started.md).

## Dokumentasi

Semua dokumentasi ada di [docs/](docs/README.md). Untuk kontributor (manusia maupun AI agent), baca [AGENTS.md](AGENTS.md) terlebih dahulu.

## Lisensi

Belum ditentukan. Putuskan sebelum repo dibuka ke publik (lihat [docs/roadmap.md](docs/roadmap.md)).
