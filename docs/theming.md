# Tema: sections + blocks

Pemilik toko bisa menyusun halaman beranda tanpa mengedit kode lewat tab **Tema** di admin. Tema disimpan sebagai JSON di `store_settings.metadata.theme` ([ADR 0016](decisions/0016-tema-sections-blocks.md)), divalidasi dengan Zod dari `@tokobase/shared`, dan dirender di storefront Astro SSR.

## Model

- **Section** = bagian halaman berurutan. Jenis yang didukung: `hero`, `featured_products`, `rich_text`, `cta`.
- **Block** = konten di dalam section. Jenis yang didukung: `heading`, `text`, `button`, `product`.
- Tiap section punya `id`, `type`, `settings` (mis. `limit`, `title`, `align`, `imageKey`), dan array `blocks`.
- Bila belum ada tema tersimpan, storefront memakai `defaultTheme()` dari `@tokobase/shared`.

## Endpoint

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/setup/theme` | Tema publik untuk storefront |
| GET | `/api/v1/admin/theme` | Tema untuk editor (butuh sesi admin) |
| PUT | `/api/v1/admin/theme` | Simpan tema; divalidasi `themeSchema` |

CTA pada editor membuka `VITE_STOREFRONT_URL` (default `http://localhost:4321`) untuk melihat hasil.

## Editor

Tab **Tema** menyediakan:

- tambah section baru (pilih jenis), naik/turunkan urutan, hapus section;
- edit `settings` per section (judul, jumlah produk, gambar, perataan);
- tambah/hapus blok `heading`, `text`, `button` beserta teks, label, dan tautannya;
- tombol simpan dan pratinjau toko.

Perubahan langsung dipakai storefront setelah halaman dimuat ulang (SSR mengambil tema dari API setiap request).

## Batasan saat ini

- Hanya halaman beranda yang bisa disusun; belum ada layout per halaman.
- Belum ada drag-and-drop, upload tema, atau paket `theme.json` untuk developer.
- Belum ada HTML/CSS bebas dari editor — semua konten divalidasi dan dirender sebagai teks/tautan.
- Gambar hero memakai kunci objek R2 yang sudah diunggah lewat admin.
- Belum ada cache rendering; setiap SSR memanggil API sekali untuk tema (dan sekali untuk produk bila ada section `featured_products`).

## Rencana

- Paket tema yang bisa dipilih pemilik toko, dengan skema versi.
- Editor drag-and-drop dan pratinjau langsung (iframe).
- Section tambahan: FAQ, testimoni, newsletter, peta, dan gallery.
- Cache hasil render tema di KV bila biaya SSR menjadi masalah.
