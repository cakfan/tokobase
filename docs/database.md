# Database

D1 (SQLite) dengan Drizzle ORM. Skema ada di `packages/db/src/schema.ts`; migrasi di `packages/db/migrations/`.

## Tabel

| Tabel | Fungsi |
|---|---|
| `products`, `product_variants` | Katalog. Harga dan stok ada di varian (`stock` fisik, `reserved` yang ditahan pesanan belum dibayar). |
| `orders`, `order_items` | Pesanan. Item menyimpan snapshot nama dan harga saat checkout. |
| `payments` | Percobaan pembayaran (satu pesanan bisa punya beberapa). Unique `(provider, provider_ref)`. |
| `payment_events` | Setiap webhook yang masuk. Unique `(provider, event_id)` untuk idempotensi. |
| `order_events` | Audit log perubahan status pesanan (siapa, kapan, kenapa). |
| `user`, `session`, `account`, `verification`, `two_factor` | Autentikasi admin oleh Better Auth. Lihat [authentication.md](authentication.md). |

`products.metadata.images` menyimpan array kunci objek R2 (lihat [catalog.md](catalog.md)); `product_variants.reserved` hanya diubah oleh reservasi checkout, bukan oleh form admin.

## Konvensi

- **ID** berupa text (UUID/ULID dibuat di aplikasi), bukan autoincrement, agar mudah dipindah antar database.
- **Uang** integer rupiah. Tidak ada float.
- **Waktu** epoch milidetik (`timestamp_ms` di Drizzle).
- **`metadata`** JSON untuk data tambahan plugin/tema; jangan menambah kolom inti untuk kebutuhan sekali pakai.
- Hapus bertingkat (`cascade`) hanya untuk data turunan; riwayat transaksi tidak boleh hilang saat produk dihapus (`variant_id` di `order_items` memakai `set null`).

## Alur perubahan skema

```bash
# 1. ubah packages/db/src/schema.ts
bun run db:generate            # menghasilkan SQL di packages/db/migrations
bun run db:migrate:local       # uji di D1 lokal
# 2. commit file migrasi bersama perubahan schema
```

Jangan mengedit migrasi yang sudah diterapkan di lingkungan lain; buat migrasi baru.

## Yang belum ada

Pelanggan/akun, alamat tersimpan, kategori, kupon, pengaturan toko. Lihat [roadmap.md](roadmap.md).
