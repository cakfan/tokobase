# 0011. Keranjang storefront disimpan di browser

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Storefront butuh keranjang sebelum checkout. Pilihannya: endpoint keranjang di server + D1, sesi Cloudflare KV, atau `localStorage` di browser. Satu toko = satu deployment tanpa akun pembeli (checkout tamu), dan roadmap belum memasukkan akun pelanggan.

## Keputusan

1. Keranjang disimpan di `localStorage` browser dengan kunci `tokobase_cart`, berisi snapshot varian dan jumlah.
2. Tidak ada tabel atau endpoint keranjang di server pada tahap ini.
3. Harga di keranjang hanya untuk tampilan; checkout selalu mengirim `variantId` + `quantity`, dan server menghitung ulang total dari database.
4. Jumlah dibatasi oleh `stock - reserved` yang disimpan sebagai `max` di snapshot.
5. Setelah checkout berhasil, keranjang dikosongkan.

## Konsekuensi

- Positif: tidak ada biaya D1/KV untuk keranjang, implementasi kecil, dan tidak perlu akun pembeli.
- Negatif: keranjang tidak sinkron lintas perangkat dan hilang bila data browser dihapus.
- Risiko: harga bisa berubah antara saat ditambahkan dan checkout; ini disampaikan di UI dan server tetap menjadi sumber kebenaran.
- Perlu dipantau: bila akun pelanggan atau keranjang lintas perangkat dibutuhkan, pindahkan ke server dengan tabel/sesi baru dan ADR pengganti.
