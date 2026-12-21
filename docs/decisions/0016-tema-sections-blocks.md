# 0016. Tema disimpan sebagai JSON di metadata, dirender dari section tetap

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Pemilik toko non-teknis ingin mengubah tampilan beranda tanpa menyunting kode. Tema yang sepenuhnya bebas (HTML/CSS pengguna) berisiko pada keamanan dan sulit dijamin kompatibel dengan SSR di Workers free tier. Skema inti juga harus tetap kecil.

## Keputusan

1. Konfigurasi tema disimpan di `store_settings.metadata.theme` sebagai JSON, bukan tabel baru — mengikuti aturan `metadata` untuk data tambahan.
2. Skema didefinisikan dengan Zod di `@tokobase/shared`: daftar `sections` berurutan, tiap section berisi `settings` dan `blocks`.
3. Jenis section dan blok dibatasi: `hero`, `featured_products`, `rich_text`, `cta`; blok `heading`, `text`, `button`, `product`. Komponen Astro `ThemeSection.astro` menjadi satu-satunya renderer.
4. Bila tidak ada konfigurasi, storefront memakai `defaultTheme()` dari shared.
5. Editor di admin mengubah urutan dan isi, lalu menyimpan lewat `PUT /api/v1/admin/theme`; storefront membaca `GET /api/v1/setup/theme` setiap SSR.

## Konsekuensi

- Positif: tidak ada kolom/skema baru, tidak ada eksekusi kode pengguna, dan editor langsung memberi hasil yang sama dengan render produksi.
- Negatif: Fleksibilitas terbatas pada section yang sudah ditulis developer; perubahan type baru butuh kode + skema.
- Risiko: tema tersimpan bisa kosong/corrupt; `themeSchema.safeParse` memberi fallback ke tema awal sehingga storefront tidak error.
- Perlu dipantau: biaya SSR bila banyak section/produk, dan kebutuhan paket tema/versi skema bila banyak toko menginginkan tampilan berbeda.
