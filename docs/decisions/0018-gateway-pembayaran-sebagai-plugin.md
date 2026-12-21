# 0018. Gateway pembayaran sebagai plugin yang dipilih di UI

- Status: diterima
- Tanggal: 2026-12-22

## Konteks

Adapter pembayaran awal didaftarkan secara statis di `registry.ts`, sehingga mengganti atau menambah gateway butuh deploy. Pemilik toko ingin memilih sendiri gateway yang dipakai (doit.id, Midtrans, Xendit, atau lainnya) tanpa mengubah kode. Workers tidak aman untuk menjalankan kode arbitrary milik pengguna, dan kredensial tidak boleh disimpan di D1 atau diketik di browser.

## Keputusan

1. `PaymentAdapter` diperluas dengan `configKeys` (nama variabel lingkungan yang dibutuhkan) dan `listMethods(env)` (daftar metode untuk pembeli).
2. Adapter bawaan tetap dikompilasi di Worker (`manual`, `doit`, `midtrans`), tetapi **aktif/nonaktif dan urutannya** disimpan di `store_settings.metadata.paymentGateways` dan diatur lewat admin.
3. Endpoint `GET /api/v1/payment-methods` mengembalikan hanya metode dari gateway yang aktif. Storefront mengambil daftar ini, bukan hardcode; checkout memvalidasi provider dan metode di server.
4. Kredensial tetap lewat `wrangler secret put` / `.dev.vars`. UI hanya menampilkan status "siap / belum dikonfigurasi" berdasarkan `configKeys`.
5. Beberapa gateway boleh aktif bersamaan; pembeli memilih metode. Perubahan konfigurasi memancarkan event `payment.gateway.changed`.
6. Gateway kustom tanpa deploy baru bisa dilakukan lewat layanan eksternal berbasis HTTP callback — **tidak masuk tahap ini** karena perlu tinjauan SSRF dan autentikasi.
7. Xendit ditunda sampai pola ini terbukti dengan Midtrans.

## Konsekuensi

- Positif: pemilik toko bisa mengaktifkan beberapa gateway tanpa deploy; metode checkout selalu sesuai konfigurasi server; tidak ada rahasia di database/UI.
- Negatif: gateway baru masih memerlukan kode + deploy untuk ditambahkan ke daftar bawaan.
- Risiko: adapter dengan kredensial belum diisi tetap bisa diaktifkan UI; checkout akan gagal dengan `payment_failed` dan stok dikembalikan. UI menampilkan peringatan.
- Perlu dipantau: daftar metode dinamis dari doit.id dapat berubah; fallback statis dipakai bila API gagal.
