# Katalog: produk dan varian

Produk dan varian dikelola admin lewat API yang sama dengan yang dipakai storefront. Skema tabel ada di [database.md](database.md); keputusan penyimpanan gambar ada di [ADR 0007](decisions/0007-penyimpanan-media.md).

## Endpoint publik

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/products` | Daftar produk `active` beserta variannya, maks. 100, terbaru dulu |
| GET | `/api/v1/products/:slug` | Detail satu produk aktif beserta variannya |
| GET | `/api/media/:key` | Melayani gambar produk dari R2 |

Produk `draft` dan `archived` tidak pernah dikembalikan ke pembeli.

## Endpoint admin

Semua butuh sesi admin (cookie Better Auth).

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/admin/products` | Semua produk; filter `?status=draft\|active\|archived` |
| GET | `/api/v1/admin/products/:id` | Detail + varian |
| POST | `/api/v1/admin/products` | Buat produk |
| PATCH | `/api/v1/admin/products/:id` | Ubah produk (sebagian field) |
| DELETE | `/api/v1/admin/products/:id` | Hapus produk + variannya |
| POST | `/api/v1/admin/products/:productId/variants` | Tambah varian |
| PATCH | `/api/v1/admin/products/variants/:id` | Ubah varian |
| DELETE | `/api/v1/admin/products/variants/:id` | Hapus varian |
| POST | `/api/v1/admin/media` | Upload gambar (multipart, field `file`) |

## Aturan input

Divalidasi dengan Zod dari `@tokobase/shared` di batas API.

- `slug`: huruf kecil, angka, tanda hubung; unik. Contoh `kaos-polos-hitam`.
- `name`: 1–200 karakter. `description`: maks. 5000 karakter.
- `status`: `draft` (default), `active`, atau `archived`.
- `sku`: unik secara global, 1–100 karakter.
- `price`: **integer rupiah** ≥ 0. Tidak ada desimal.
- `stock`: integer 0–1.000.000. `reserved` tidak bisa diisi klien; hanya reservasi checkout yang mengubahnya.
- `metadata`: JSON bebas untuk data tambahan (mis. `images`).

Respons error: `400 invalid_input` (detail Zod), `404 not_found`, `409 slug_taken` / `sku_taken`, `401 unauthorized`.

Daftar produk mengambil semua varian dalam **satu query** (`inArray`) lalu mengelompokkannya di memori — bukan satu query per produk.

## Gambar produk

1. Admin mengunggah file ke `POST /api/v1/admin/media` (multipart `file`).
2. API menyimpan bytes ke R2 dengan kunci `products/<uuid>.<ekstensi>` dan mengembalikan `{ key, url }`.
3. Kunci disimpan di `metadata.images` produk, bukan di kolom baru.
4. Gambar dibaca publik lewat `GET /api/media/<key>`.

Batas: JPG/PNG/WebP/AVIF, maks. 2 MB per file. Tidak ada resize/kompresi di Worker (biaya CPU free tier sangat kecil). Kunci divalidasi dengan pola tetap agar tidak bisa mengakses objek R2 lain.

## UI admin

Tab **Produk** di `apps/admin/src/components/ProductsPanel.tsx`: buat/ubah/hapus produk, kelola varian, unggah dan pratinjau gambar. Klien API ada di `apps/admin/src/api.ts`; gunakan `VITE_API_URL` bila API berada di origin lain.

## Yang belum ada

- Slug otomatis dari nama produk.
- Penghapusan objek R2 saat produk/gambar dihapus (objek yatim perlu job terpisah).
- Varian dengan harga per satuan, diskon, atau stok gabungan.
- Pencarian/ filter katalog sisi server untuk lebih dari 100 produk.
