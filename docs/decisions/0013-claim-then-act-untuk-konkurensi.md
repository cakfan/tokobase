# 0013. Claim-then-act untuk operasi konkuren di D1

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

D1 tidak menyediakan transaksi interaktif. `db.batch` bersifat atomik, tetapi statement di dalamnya tidak bisa bergantung pada hasil statement sebelumnya. Beberapa alur membaca status, memeriksa di aplikasi, lalu menulis status + event audit + efek samping dalam satu batch. Bila dua request membaca status yang sama sebelum salah satu commit, guard UPDATE hanya membiarkan satu yang mengubah status, tetapi **dua-duanya tetap menulis event audit**.

## Keputusan

1. Untuk `confirmPayment`, `transitionOrder`, dan `handlePaymentWebhook`, gunakan pola **claim-then-act**:
   - klaim baris dengan `UPDATE … WHERE status = <lama> (AND processed_at IS NULL)` + `returning()`;
   - bila klaim gagal, hentikan proses tanpa menulis efek samping;
   - baru setelah klaim berhasil, tulis `order_events`, penandaan webhook, dan perubahan stok.
2. Bila klaim pertama berhasil tetapi klaim kedua gagal (mis. pembayaran sudah ditangani webhook saat admin mengonfirmasi), kembalikan klaim pertama ke status semula dengan guard.
3. Guard pada stok (`reserved >= qty`) tetap dipertahankan sebagai lapisan kedua terhadap oversell.
4. `payment_events` diveryfikasi dengan klaim `processed_at IS NULL`, sehingga replay paralel tidak diproses dua kali.
5. Regresi diuji dengan `bun run test:race` pada SQLite in-memory: konfirmasi ganda, transisi ganda, webhook duplikat, dan signature palsu.

## Konsekuensi

- Positif: status akhir dan audit trail konsisten walau ada request bersamaan; tidak ada event "paid" ganda.
- Negatif: ada tambahan satu atau dua round-trip ke D1 per operasi, dan logika kompensasi perlu dibaca dengan teliti saat diubah.
- Perlu dipantau: perubahan driver Drizzle pada perilaku `returning()` dan urutan klaim bila ada alur baru (mis. refund otomatis).
