# Arsitektur

## Prinsip

1. **Satu toko, satu deployment**, di akun Cloudflare pemilik toko. Setiap toko memakai free tier miliknya sendiri, datanya sepenuhnya milik mereka, dan tidak ada biaya hosting di pihak pengembang proyek. Uang tidak pernah melewati kita. Lihat [ADR 0002](decisions/0002-satu-toko-satu-deployment.md).
2. **Admin dan storefront terpisah**, keduanya klien dari API yang sama. Storefront bisa diganti total tanpa menyentuh admin.
3. **Logika domain di `packages/core`**, bukan di route. Route API tipis: validasi, panggil core, kembalikan hasil.
4. **Fundamental dulu**: autentikasi admin, pembayaran lewat adapter, status lewat state machine, webhook idempoten, sebelum fitur.
5. **Autentikasi di API, bukan di tiap app**: admin dan storefront adalah klien dari sesi yang sama. Lihat [ADR 0006](decisions/0006-autentikasi-admin.md).
6. **Gambar di R2, referensinya di D1**: Worker tidak memproses gambar. Lihat [ADR 0007](decisions/0007-penyimpanan-media.md).

## Diagram

```
 Pembeli ──> storefront (Astro SSR, Workers) ──┐
                                                ├──> api (Hono, Workers) ──> D1 (SQLite)
 Pemilik ──> admin (React SPA, static assets) ──┘          │   │
                                                           │   ├──> R2   (gambar produk)
 Provider pembayaran ── webhook ───────────────────────────┘   └──> KV   (cache, rencana)
 Cron Trigger ──> api (pesanan kedaluwarsa, pelepasan stok)
```

## Komponen

| Komponen | Teknologi | Tanggung jawab |
|---|---|---|
| `apps/api` | Hono, Workers | REST API, webhook pembayaran, cron |
| `apps/admin` | React, Vite | Masuk, kelola produk/varian dan pengguna, pesanan, pengaturan |
| `apps/storefront` | Astro SSR | Katalog, keranjang, checkout |
| `packages/db` | Drizzle, D1 | Skema dan migrasi |
| `packages/core` | TypeScript murni | State machine, adapter dan webhook pembayaran |
| `packages/shared` | Zod | Validasi dan helper uang yang dipakai bersama |

## Batasan Cloudflare yang memengaruhi desain

Angka bisa berubah; cek halaman pricing dan limits Cloudflare sebelum mengandalkannya.

- **CPU per request di Workers free sangat kecil** (sekitar 10 ms). Hindari komputasi berat; cache hasil katalog di KV.
- **D1 free punya batas baca/tulis harian dan ukuran database.** Cukup untuk toko kecil-menengah; hindari query boros.
- **D1 tidak mendukung transaksi interaktif.** Gunakan `db.batch` dengan guard `where`. Untuk stok yang harus atomik di bawah beban tinggi, rencananya memakai Durable Object.
- **Runtime Workers bukan Node.** Pakai Web API. Itu alasan stack ini TypeScript dan bukan Laravel/PHP.
- **Risiko lock-in** dikurangi dengan menjaga akses data lewat Drizzle dan menaruh akses storage di satu lapisan, supaya migrasi ke Postgres/S3 tetap mungkin.

## Ekstensibilitas (rencana)

- Adapter untuk pembayaran, ongkos kirim, dan email.
- Hooks/event (mis. `order.created`) untuk plugin.
- Tema berbasis sections + blocks ([theming.md](theming.md)).
- Kolom `metadata` JSON di tabel inti untuk data tambahan.
