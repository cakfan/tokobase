# 0002. Satu toko, satu deployment

- Status: diterima
- Tanggal: 2026-12-20

## Konteks

Proyek open source yang dipakai banyak orang. Pilihan: satu platform multi-tenant, atau tiap toko di-deploy sendiri.

## Keputusan

Setiap toko berjalan sebagai deployment terpisah di akun Cloudflare pemiliknya.

## Konsekuensi

- Free tier dihitung per akun pemilik toko; tidak ada biaya hosting bagi pengembang proyek.
- Data sepenuhnya milik pemilik toko; tidak ada isolasi tenant yang perlu dirancang.
- Kredensial pembayaran milik toko; uang tidak melewati kita, jadi tidak ada beban izin PJP.
- Proses instalasi harus semudah mungkin (tombol Deploy to Cloudflare + setup wizard), karena pengguna sasaran non-teknis.
- Versi hosted multi-tenant bukan tujuan sekarang; bila kelak diinginkan, perlu ADR baru.
