# 0005. Identitas visual Tokobase

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Setelah nama Tokobase dipilih (ADR 0004), dibutuhkan identitas visual yang modern, unik, dan tetap terbaca di berbagai media (favicon 16 px, cetak satu warna, latar gelap).

## Keputusan

- Konsep "tenda di atas fondasi": kios berkanopi bergelombang tiga dengan dua tiang, berdiri di atas bar fondasi berwarna kunyit yang terpisah celah.
- Palet: Tinta, Kobalt (primer), Kunyit (aksen), Kapur. Kobalt dipilih karena kontrasnya memadai di latar terang (5,2:1) dan gelap (3,5:1).
- Tipografi: Plus Jakarta Sans (OFL) dan JetBrains Mono.
- Aset dihasilkan dari satu skrip (`brand/source/generate_assets.py`), wordmark dikonversi menjadi path.
- Admin memakai merek Tokobase; storefront memakai merek pemilik toko.

## Riwayat

Versi pertama (satu tiang di bawah tiga lengkung, membentuk huruf T) dibatalkan pada 2026-12-21 setelah ditunjuk bahwa bentuknya bisa terbaca sebagai isyarat jari tengah. Alternatif yang dibandingkan: konter toko, etalase berjendela, tumpukan lapisan. Dipilih kios dua tiang karena paling jelas terbaca sebagai lapak dan tidak punya elemen menjulur.

## Konsekuensi

- Pemeliharaan identitas terpusat: ubah geometri/palet di satu tempat lalu regenerasi.
- Perlu pemeriksaan merek dan kebijakan lisensi aset sebelum rilis publik.
- Kunyit berdekatan dengan oranye merek lain; dipakai hanya sebagai aksen kecil.
