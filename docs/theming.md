# Tema (rencana, belum diimplementasikan)

Tujuan: pemilik toko non-teknis bisa mengubah tampilan tanpa kode, dan developer bisa membuat tema baru dengan mudah.

## Konsep: sections + blocks

- Tema = paket komponen **section** (hero, grid produk, banner, FAQ, ...) + template halaman + skema pengaturan.
- Tata letak halaman, menu, dan pengaturan disimpan sebagai **JSON di D1**; admin menyediakan editor untuk mengubahnya.
- Developer membuat tema dengan menulis komponen Astro dan satu berkas `theme.json` yang mendeklarasikan section dan pengaturannya.

## Pertanyaan terbuka

- Format `theme.json` dan versi skemanya.
- Cara tema dipasang oleh pengguna non-teknis (paket di repo, atau unggah?).
- Cara render section dinamis di Astro SSR dengan CPU terbatas (cache hasil render di KV?).
- Cara membatasi apa yang boleh dilakukan tema (keamanan).

Catat keputusan akhirnya sebagai ADR sebelum implementasi.
