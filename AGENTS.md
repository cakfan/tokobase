# AGENTS.md

Panduan untuk AI coding agent dan kontributor. Baca seluruhnya sebelum mengubah kode. Penjelasan lebih lengkap ada di `docs/`. Alur issue, branch, commit, PR, dan CI ada di [`docs/workflow.md`](docs/workflow.md).

## Ringkasan proyek

**Tokobase**: toko online open source di Cloudflare free tier. Satu toko = satu deployment di akun Cloudflare pemilik toko (lihat `docs/decisions/0002-satu-toko-satu-deployment.md`). Admin dan storefront adalah aplikasi terpisah yang berbicara ke satu API.

Stack: TypeScript, Bun (workspaces) + Turborepo, Hono (Workers), D1 + Drizzle, React + Vite (admin), Astro SSR (storefront), Zod.

## Peta repo

| Path | Isi |
|---|---|
| `apps/api` | Worker Hono: route, webhook, cron. Tipis: logika bisnis ada di `packages/core`. |
| `apps/admin` | SPA React untuk pemilik toko. |
| `apps/storefront` | Astro SSR untuk pembeli. |
| `packages/db` | Skema Drizzle (`src/schema.ts`) dan migrasi (`migrations/`). |
| `packages/core` | Logika domain: `state-machine.ts`, `payments.ts`. |
| `packages/shared` | Skema Zod dan helper uang yang dipakai semua aplikasi. |
| `brand/` | Logo (SVG/PNG), `tokens.css`, skrip pembuat aset. Panduan: `docs/brand-guideline.md`. |
| `docs/` | Dokumentasi dan ADR. |

Paket internal diekspor sebagai source TypeScript (tanpa langkah build). Jangan menambah build step untuk paket `packages/*` tanpa alasan kuat.

## Perintah

```bash
bun install
bun run dev                 # semua aplikasi
bun run typecheck           # WAJIB hijau sebelum selesai
bun run build
bun run db:generate         # buat migrasi baru setelah mengubah schema.ts
bun run db:migrate:local    # terapkan migrasi ke D1 lokal
```

Satu aplikasi saja: `bun run --filter @tokobase/api dev`.

## Aturan yang tidak boleh dilanggar

1. **Uang = integer rupiah.** Tidak ada float, tidak ada desimal. Total dihitung di server, tidak pernah dipercaya dari klien.
2. **Status pesanan/pembayaran hanya berubah lewat `packages/core/src/state-machine.ts`.** Jangan menulis kolom `status` langsung tanpa memeriksa `canTransition*`.
3. **Webhook harus idempoten dan terverifikasi.** Verifikasi signature di adapter, catat event di `payment_events` (unique `provider + event_id`), dan setiap UPDATE diberi guard status.
4. **Cek jumlah bayar** pada event `paid`: harus sama dengan `payments.amount`.
5. **Jangan commit rahasia.** API key dan signing secret lewat `wrangler secret put` atau `.dev.vars`. Jangan hardcode.
6. **Kode harus jalan di Workers**, bukan Node: tanpa `fs`, `child_process`, atau library yang bergantung pada keduanya. Pakai Web API (`fetch`, `crypto.subtle`, `Request/Response`).
7. **Batas free tier:** CPU per request sangat kecil (sekitar 10 ms di Workers free). Jangan menaruh komputasi berat di Worker (pemrosesan gambar, PDF, loop besar). Hindari N+1 query ke D1; gunakan `db.batch` atau JOIN.
8. **D1 tidak punya transaksi interaktif.** Gunakan `db.batch([...])` dan guard `where`. Operasi yang butuh atomisitas kuat (stok saat beban tinggi) direncanakan pindah ke Durable Object.
9. **Satu provider pembayaran = satu adapter** di `apps/api/src/payments/`, didaftarkan di `registry.ts`. Jangan menaruh kode spesifik provider di `packages/core`.
10. **Skema inti tetap kecil.** Data tambahan dari plugin/tema masuk kolom `metadata` JSON.
11. **Identitas visual:** jangan memodifikasi file di `brand/logo` dan `brand/exports` dengan tangan. Ubah `brand/source/generate_assets.py` atau `brand/tokens.css`, jalankan ulang, dan perbarui `docs/brand-guideline.md`. UI admin memakai token dari `brand/tokens.css` (bukan warna mentah). Storefront adalah merek pemilik toko, bukan Tokobase.

## Konvensi

- **Sebelum commit, jalankan `bun run review`** dan baca ulang diff yang dibuat/diubah. Skrip `scripts/review.ts` memeriksa whitespace, rahasia, typecheck, dan build; checklist manualnya tetap wajib dipastikan. Lihat `docs/workflow.md`.
- **Package manager: Bun.** Pakai `bun install` dan `bun run <skrip>`, jangan pnpm atau npm. Commit `bun.lock`. Untuk binari seperti Wrangler gunakan `bunx`.
- Kode, nama variabel, dan pesan commit dalam **bahasa Inggris**. Dokumentasi dan teks UI dalam **bahasa Indonesia** (lihat ADR 0001 bagian bahasa).
- TypeScript strict. Hindari `any`; bila terpaksa, beri komentar alasan.
- Validasi input di batas sistem (route API) dengan Zod dari `@tokobase/shared`.
- Commit kecil dan fokus, format `type: ringkasan` (`feat`, `fix`, `docs`, `refactor`, `chore`).
- Perubahan skema = jalankan `bun run db:generate` dan commit file migrasi. Jangan mengedit migrasi yang sudah pernah diterapkan.

## Definisi selesai

Sebuah perubahan dianggap selesai bila:

- [ ] `bun run typecheck` dan `bun run build` lolos.
- [ ] Bila mengubah skema: migrasi dibuat dan `bun run db:migrate:local` berhasil.
- [ ] **Dokumentasi di `docs/` ikut diperbarui** (arsitektur, pembayaran, database, roadmap, sesuai yang terdampak).
- [ ] Keputusan arsitektur baru dicatat sebagai ADR di `docs/decisions/`.
- [ ] Tidak ada rahasia atau data pribadi di diff.

## Yang belum ada (jangan berpura-pura sudah ada)

Gateway pembayaran lain selain doit.id dan Midtrans (Xendit, dll). Autentikasi admin ada di `docs/authentication.md`, CRUD produk/varian di `docs/catalog.md`, checkout + reservasi stok di `docs/checkout.md`, adapter `manual` dan `doit` di `docs/payments.md`, cron kedaluwarsa di `docs/cron.md`, storefront di `docs/storefront.md`, pesanan admin di `docs/orders.md`, ongkir + email di `docs/shipping-email.md`, setup wizard di `docs/setup.md`, tema di `docs/theming.md`, dan event plugin di `docs/plugins.md`. Lihat `docs/roadmap.md` untuk urutan pengerjaan dan perbarui daftar itu saat menyelesaikan item.

## Bila ragu

Utamakan kesederhanaan dan keterbacaan. Tanyakan atau catat sebagai pertanyaan terbuka di `docs/roadmap.md` daripada menebak keputusan produk.
