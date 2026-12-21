# 0003. Adapter pembayaran, state machine, dan webhook idempoten

- Status: diterima
- Tanggal: 2026-12-20

## Konteks

Provider pembayaran di Indonesia beragam dan bisa berubah. Webhook bisa terkirim berulang atau tidak berurutan. D1 tidak punya transaksi interaktif.

## Keputusan

- Semua provider mengimplementasikan interface `PaymentAdapter`; tahap awal memakai transfer manual dengan kode unik.
- Aturan transisi status pesanan dan pembayaran hanya ada di `state-machine.ts`.
- Webhook dicatat di `payment_events` dengan unique `(provider, event_id)`; perubahan diterapkan lewat `db.batch` dengan guard `where status = ...`.
- Jumlah pada event `paid` harus cocok dengan tagihan.
- Uang disimpan sebagai integer rupiah; `payments` terpisah dari `orders`.

## Konsekuensi

- Menambah provider cukup menulis satu adapter.
- Pengurangan stok yang butuh atomisitas kuat belum terjamin hanya dengan `batch`; direncanakan Durable Object bila terbukti perlu.
- Event yang diabaikan (jumlah beda, transisi tidak valid) harus terlihat di admin agar tidak terlewat.
