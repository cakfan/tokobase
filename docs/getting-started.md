# Memulai (lokal)

## Prasyarat

- Node.js 20 atau lebih baru (tetap dibutuhkan oleh Wrangler dan Astro; Bun dipakai sebagai package manager dan task runner)
- Bun 1.5 atau lebih baru (versi yang dipakai saat pengujian) (`curl -fsSL https://bun.sh/install | bash`)
- Tidak perlu akun Cloudflare untuk pengembangan lokal. Wrangler menjalankan D1 lokal (SQLite) dan Worker lewat `workerd`.

## Langkah

```bash
bun install
bun run db:migrate:local     # terapkan migrasi ke D1 lokal (disimpan di apps/api/.wrangler)
bun run dev                  # jalankan api, admin, storefront bersamaan
```

| Aplikasi | URL | Catatan |
|---|---|---|
| API | http://localhost:8787 | cek `GET /health` dan `GET /api/v1` |
| Admin | http://localhost:5173 | proxy `/api` ke API |
| Storefront | http://localhost:4321 | alamat API dari `PUBLIC_API_URL` |

Salin `apps/api/.dev.vars.example` menjadi `apps/api/.dev.vars` untuk rahasia lokal, dan `apps/storefront/.env.example` menjadi `.env` bila perlu mengubah alamat API. Untuk autentikasi, isi `BETTER_AUTH_SECRET` dengan nilai unik (mis. `openssl rand -base64 32`); `BETTER_AUTH_URL=http://localhost:8787` dan `ADMIN_ORIGINS=http://localhost:5173` sudah cocok untuk dev.

Buka admin di http://localhost:5173 dan daftar satu akun. Akun pertama menjadi admin; setelah itu formulir daftar hilang dan pengguna berikutnya dibuat dari menu **Pengguna**. Detail di [authentication.md](authentication.md).

## Perintah yang sering dipakai

```bash
bun run typecheck                       # cek tipe seluruh monorepo
bun run build                           # build semua
bun run db:generate                     # buat migrasi dari perubahan schema.ts
bun run --filter @tokobase/api dev          # satu aplikasi saja
```

## Mereset database lokal

Hapus folder `apps/api/.wrangler/state`, lalu jalankan lagi `bun run db:migrate:local`.

## Masalah umum

- **Storefront menampilkan peringatan `SESSION` / KV:** adapter Cloudflare Astro mengaktifkan sesi berbasis KV secara default. Belum dipakai sekarang. Tambahkan binding KV `SESSION` di `apps/storefront/wrangler.jsonc` sebelum deploy, atau nonaktifkan sesi bila tidak diperlukan.
- **`database_id` berisi `REPLACE_WITH_D1_ID`:** wajar untuk lokal. Ganti saat deploy (lihat [deployment.md](deployment.md)).
- **Halaman admin kosong/blank:** buka lewat `http://localhost:5173` (Vite), bukan file `dist/index.html` langsung. Better Auth membutuhkan base URL absolut; klien admin memakai origin halaman atau `VITE_API_URL` bila API di origin lain. Cek console browser untuk error `Invalid base URL`.
