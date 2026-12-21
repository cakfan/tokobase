# Pembayaran

## Strategi bertahap

1. **Fase 1 (fondasi):** transfer bank manual dengan kode unik (mis. total Rp150.237) dan konfirmasi manual oleh admin; COD opsional. Tanpa gateway, tanpa KYC.
2. **Fase 2:** satu adapter gateway. Kandidat pertama: doit.id (VA, QRIS, transfer bank; tanpa langganan bulanan).
3. **Fase 3:** adapter lain (Midtrans/Xendit) untuk kartu dan e-wallet. Provider setara; pemilik toko bebas memilih.

Prinsip: **kunci kredensial milik pemilik toko, disimpan di deployment mereka.** Uang tidak lewat pengembang proyek, jadi tidak ada beban izin PJP atau risiko regulasi di sisi kita.

## Kontrak adapter

Didefinisikan di `packages/core/src/payments.ts`:

```ts
interface PaymentAdapter<Env> {
  id: string;
  displayName: string;
  createPayment(input, env): Promise<CreatePaymentResult>;
  parseWebhook(request, env): Promise<NormalizedPaymentEvent>; // wajib verifikasi signature
  getStatus?(providerRef, env): Promise<PaymentStatus>;
  cancel?(providerRef, env): Promise<void>;
}
```

Implementasi konkret ditaruh di `apps/api/src/payments/<provider>.ts` dan didaftarkan di `apps/api/src/payments/registry.ts`. Route webhook: `POST /api/v1/webhooks/:provider`.

## State machine

Satu-satunya sumber aturan transisi: `packages/core/src/state-machine.ts`.

```
Pesanan:    awaiting_payment -> paid | cancelled
            paid -> processing | refunded | cancelled
            processing -> shipped | refunded | cancelled
            shipped -> completed | refunded
            completed -> refunded
            (cancelled, refunded = terminal)

Pembayaran: pending -> paid | failed | expired | cancelled
            paid -> refunded
            (failed, expired, cancelled, refunded = terminal)
```

## Penanganan webhook (`handlePaymentWebhook`)

1. Adapter memverifikasi signature; gagal = `WebhookVerificationError` (route membalas 401).
2. Event dicatat di `payment_events`. Unique `(provider, event_id)` membuat kiriman ulang tidak diproses dua kali.
3. Pembayaran dicari lewat `(provider, provider_ref)`; tidak ketemu = diabaikan dan dicatat.
4. Event `paid` dengan jumlah berbeda dari `payments.amount` diabaikan dan ditandai `amount_mismatch` (sebaiknya muncul sebagai peringatan di admin).
5. Transisi yang tidak valid (mis. `expired` setelah `paid`) diabaikan.
6. Perubahan diterapkan lewat `db.batch`, setiap UPDATE dengan guard status, lalu event ditandai selesai.

Route membalas 200 setelah event tercatat agar provider tidak mengirim ulang tanpa henti.

## Adapter `manual` (sudah tersedia)

Adapter di `apps/api/src/payments/manual.ts`, terdaftar sebagai provider `manual` di `registry.ts`. Saat checkout, adapter:

- menambahkan **kode unik 3 digit** (100–999) yang di-hash dari ID pembayaran, sehingga jumlah transfer menjadi berbeda untuk tiap pesanan;
- mengembalikan rekening tujuan dari konfigurasi toko (`MANUAL_BANK_NAME`, `MANUAL_ACCOUNT_NUMBER`, `MANUAL_ACCOUNT_HOLDER`) lewat `instructions`;
- tidak memakai webhook — `parseWebhook` sengaja menolak.

`orders.total` tetap merupakan total barang; `payments.amount` adalah jumlah tepat yang harus ditransfer (termasuk kode unik). Keduanya dicatat supaya rekonsiliasi tidak mencampur harga barang dan identitas pembayaran.

Konfigurasi rekening diisi lewat `.dev.vars` saat lokal atau `wrangler secret put` / vars saat deploy. Checkout tanpa konfigurasi ini ditolak dengan `502 payment_failed` dan stok dikembalikan.

### Konfirmasi admin

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/admin/payments` | Daftar pembayaran `pending` beserta nomor pesanan dan pembeli |
| POST | `/api/v1/admin/payments/:id/confirm` | Konfirmasi pembayaran, body `{ "amount": 150237, "note": "opsional" }` |

Aturan yang diterapkan `confirmPayment` di `packages/core/src/payments.ts`:

1. Jumlah yang dimasukkan admin **harus sama** dengan `payments.amount`, kalau tidak ditolak (`409 amount_mismatch`).
2. Transisi status dicek lewat `state-machine.ts` (`pending → paid`, `awaiting_payment → paid`).
3. Reservasi stok diubah jadi stok terpakai: `stock = stock - qty` dan `reserved = reserved - qty` untuk tiap varian, dengan guard.
4. Semua UPDATE + `order_events` (actor `admin:<userId>`) dijalankan dalam satu `db.batch` dengan guard status.

UI admin: tab **Pembayaran**. Lihat [ADR 0009](decisions/0009-pembayaran-manual.md).

## Yang masih harus dibuat

- Adapter doit.id. Cek ulang harga, fitur, dan dokumentasi API di situs mereka sebelum membangun. Catatan saat riset: platform masih baru, bukan pemegang izin PJP sendiri (menggunakan mitra berlisensi BI), dan metode yang tampil hanya VA, QRIS, dan transfer bank.
- Cron kedaluwarsa: pesanan `awaiting_payment` dengan `expires_at` lewat menjadi `cancelled` (`cancelReason: payment_expired`), pembayaran `expired`, dan stok yang direservasi dikembalikan.
- Peringatan di admin untuk event webhook dengan `amount_mismatch`.
