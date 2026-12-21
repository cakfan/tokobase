# 0009. Pembayaran manual dengan kode unik dan konfirmasi admin

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Sebelum ada gateway, pemilik toko perlu menerima transfer bank dan mencocokkan pembayaran dengan pesanan. Tanpa penanda unik, dua pesanan dengan total sama tidak bisa dibedakan. Worker juga tidak boleh menyimpan kredensial atau melakukan rekonsiliasi otomatis di luar deployment pemilik toko.

## Keputusan

1. Adapter `manual` menambahkan **kode unik 3 digit** (100–999) ke total pesanan. Kode di-hash dari ID pembayaran, sehingga stabil untuk ID yang sama dan berbeda antar pesanan.
2. `orders.total` tetap total barang; `payments.amount` adalah jumlah transfer yang harus dibayar (total + kode unik). Tidak ada kolom baru.
3. Rekening tujuan dibaca dari konfigurasi per deployment (`MANUAL_BANK_NAME`, `MANUAL_ACCOUNT_NUMBER`, `MANUAL_ACCOUNT_HOLDER`), bukan hardcode.
4. Manual tidak memakai webhook. Admin mengonfirmasi lewat `POST /api/v1/admin/payments/:id/confirm` dengan jumlah yang benar-benar diterima.
5. Konfirmasi memakai fungsi generik `confirmPayment` di `packages/core`: validasi jumlah, pengecekan transisi lewat state machine, konversi `reserved` menjadi stok terpakai, dan penulisan `order_events` dalam satu batch berguard.
6. Kode spesifik provider tetap hanya di `apps/api/src/payments/manual.ts`; core tidak tahu aturan manual.

## Konsekuensi

- Positif: rekonsiliasi manual bisa dilakukan tanpa gateway, kode unik membantu mencocokkan transfer, dan aturan status tidak diduplikasi.
- Negatif: admin harus memeriksa rekening sendiri; human error tetap mungkin, dicegah dengan kewajiban memasukkan jumlah yang sama persis.
- Risiko: bila dua pesanan kebetulan menghasilkan kode unik dan total yang sama, admin harus memakai nomor pesanan sebagai pembeda. Kode 3 digit memberi 900 kemungkinan, cukup untuk volume kecil.
- Perlu dipantau: konfigurasi rekening saat deploy dan kebijakan pengembalian dana bila pembayaran dikonfirmasi lebih dari sekali (guard status menolak transisi kedua).
