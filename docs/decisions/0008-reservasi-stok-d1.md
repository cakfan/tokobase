# 0008. Reservasi stok di D1 dengan UPDATE bersyarat dan kompensasi

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Checkout harus menjamin dua pembeli tidak bisa membeli unit fisik yang sama. D1 tidak menyediakan transaksi interaktif (`SELECT … FOR UPDATE`), dan Workers free tier tidak cocok untuk penahanan koneksi lama. Alternatif yang dipertimbangkan: baca stok lalu update (rawan race), Durable Object per variant (kuat tapi kompleks untuk tahap awal), atau UPDATE bersyarat di dalam `db.batch`.

## Keputusan

1. Stok tersedia didefinisikan sebagai `stock - reserved`. Checkout menahan stok dengan `UPDATE product_variants SET reserved = reserved + qty WHERE id = ? AND stock - reserved >= qty`.
2. Guard di `where` adalah satu-satunya penjaga terhadap oversell; tidak mempercayai hasil pemeriksaan sebelumnya.
3. Bila salah satu guard gagal (0 baris berubah), reservasi yang sudah berhasil dikembalikan lewat batch kompensasi, lalu checkout merespons 409.
4. Pesanan, item, event, dan pembayaran dibuat dalam `db.batch` terpisah setelah reservasi berhasil. Bila batch ini gagal, semua reservasi dikembalikan.
5. Durable Object ditunda sampai ada bukti beban tinggi; keputusan ini ditinjau ulang bila occurrence konflik reservasi meningkat.

## Konsekuensi

- Positif: tidak ada koneksi/transaction yang dipegang lintas request, implementasi tetap di D1 + Drizzle, dan oversell dicegah oleh database.
- Negatif: ada dua fase (reservasi lalu insert pesanan) sehingga perlu kompensasi; kode lebih panjang daripada transaksi biasa.
- Risiko: reservasi yang tidak pernah dibayar tetap mengunci stok sampai cron kedaluwarsa (roadmap item 5) diimplementasikan. Ini harus jadi prioritas sebelum produksi.
- Perlu dipantau: jumlah checkout yang gagal karena `out_of_stock` akibat race, dan ukuran batch saat banyak varian dalam satu keranjang.
