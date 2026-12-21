# Cron kedaluwarsa pesanan

Worker API menjalankan cron setiap **10 menit** (`*/10 * * * *` di `apps/api/wrangler.jsonc`). Logika ada di `packages/core/src/expiry.ts` dan dipanggil dari handler `scheduled` di `apps/api/src/index.ts` ([ADR 0010](decisions/0010-pembatalan-otomatis-pesanan.md)).

## Yang dilakukan

Untuk tiap pesanan `awaiting_payment` dengan `expires_at < now` (maks. 100 per putaran):

1. **Klaim** pesanan dengan `UPDATE … SET status = 'cancelled', cancel_reason = 'payment_expired' WHERE id = ? AND status = 'awaiting_payment' AND expires_at < ?`. Hanya satu putaran yang bisa mengklaim.
2. Tandai semua pembayaran `pending` pesanan itu menjadi `expired`.
3. Tulis `order_events`: `awaiting_payment → cancelled`, actor `system`, reason `payment_expired`.
4. Kembalikan stok: `reserved = reserved - qty` untuk tiap varian, dengan guard `reserved >= qty`.

Perubahan ke-2 sampai ke-4 dijalankan dalam satu `db.batch`. Karena klaim memakai guard, putaran berikutnya tidak memproses pesanan yang sama.

## Idempotensi dan keamanan

- Update status memakai guard, jadi kiriman cron ganda tidak mengubah status dua kali.
- Kalau pesanan dibayar tepat sebelum klaim, guard gagal dan cron tidak menyentuhnya.
- Varian yang sudah dihapus (`variant_id = null` di `order_items`) dilewati.
- Stok tidak bisa negatif karena update pelepasan diberi guard `reserved >= qty`.

## Batasan

- Satu putaran memproses maks. 100 pesanan; sisanya diproses putaran berikutnya.
- Cron berjalan di akun Cloudflare pemilik toko. Pastikan trigger terdaftar saat deploy (`wrangler deploy` membaca `triggers` dari `wrangler.jsonc`).
- `expires_at` null tidak diproses (checkout selalu mengisinya).

## Uji lokal

Wrangler menyediakan endpoint untuk memanggil scheduled handler:

```bash
bunx wrangler dev
curl -X POST -H "Content-Type: application/json" \
  -d '{"cron":"*/10 * * * *"}' \
  "http://127.0.0.1:8787/cdn-cgi/local/explorer/api/local/scheduled?worker=tokobase-api"
```

Untuk mempercepat uji, buat pesanan lewat checkout lalu mundurkan `expires_at`-nya:

```bash
bunx wrangler d1 execute DB --local \
  --command "update orders set expires_at = 1 where status = 'awaiting_payment'"
```

Setelah cron dipanggil, pesanan harus berstatus `cancelled`, pembayaran `expired`, dan `reserved` kembali ke nilai semula.
