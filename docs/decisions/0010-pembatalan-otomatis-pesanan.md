# 0010. Pembatalan otomatis pesanan kedaluwarsa lewat cron

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Checkout menahan stok selama 15 menit. Tanpa pembersihan, pembayaran yang tidak selesai mengunci stok selamanya. D1 tidak punya transaksi interaktif, dan cron bisa terpicu lebih dari sekali atau bersamaan dengan konfirmasi pembayaran.

## Keputusan

1. Trigger `*/10 * * * *` terdaftar di `apps/api/wrangler.jsonc`; handler `scheduled` memanggil `expireStaleOrders` dari `packages/core`.
2. Tiap pesanan **diklaim lebih dulu** dengan `UPDATE … WHERE status = 'awaiting_payment' AND expires_at < now`. Klaim yang gagal dilewati.
3. Setelah klaim berhasil, pembayaran pending → expired, event audit ditulis, dan stok dilepas dalam satu `db.batch` dengan guard.
4. Jumlah pesanan per putaran dibatasi 100 agar CPU dan waktu cron tetap terkendali.
5. Pelepasan stok memakai guard `reserved >= qty`; varian yang sudah dihapus dilewati.

## Konsekuensi

- Positif: stok kembali tersedia tanpa campur tangan admin, aman bila cron dijalankan ulang, dan konfirmasi pembayaran yang lewat batas waktu otomatis ditolak.
- Negatif: ada jendela kecil antara klaim dan batch pelepasan; bila batch gagal, pesanan tetap batal tetapi stok bisa belum kembali. Ini dicatat sebagai risiko dan perlu dipantau lewat log.
- Perlu dipantau: latency cron, jumlah pesanan yang terlewat per putaran, dan konsistensi `reserved` bila ada kegagalan batch.
- Alternatif yang ditunda: Durable Object dengan timer per pesanan — lebih tepat waktu tetapi menambah kompleksitas dan biaya.
