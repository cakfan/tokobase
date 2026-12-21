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
4. Status pesanan dan pembayaran **diklaim lebih dulu** dengan `UPDATE … WHERE status = <lama> … returning()`; hanya pemenang klaim yang menulis `order_events` (actor `admin:<userId>`) dan mengubah stok. Lihat [ADR 0013](decisions/0013-claim-then-act-untuk-konkurensi.md).

UI admin: tab **Pembayaran**. Lihat [ADR 0009](decisions/0009-pembayaran-manual.md).

## Adapter `doit` (sudah tersedia, butuh kredensial)

Adapter di `apps/api/src/payments/doit.ts`, terdaftar sebagai provider `doit`. Memakai API native doit.id ([dokumentasi](https://doit.id/docs/)) — bukan mode kompat Duitku/Xendit. Kredensial: `DOIT_API_KEY` dan `DOIT_WEBHOOK_SECRET` lewat `wrangler secret put` (atau `.dev.vars`). Tidak ada kredensial di repo.

Saat checkout, adapter membuat tagihan ke `POST https://pay.doit.id/v1/payments` dengan header `Authorization: Bearer <key>` dan `Idempotency-Key: <paymentId>`. Field yang dikirim: `amount` (total barang), `rail` (`qris`, `va`, atau `any` bila metode tidak dikenal), `va_bank` untuk VA, `reference` = nomor pesanan, `expires_in`, `customer`, dan `return_url`.

Respons memberi `hosted_url`, `qr_content`, `va_number`, `fee_amount`, dan `total_amount`. Karena biaya VA bisa dibebankan ke pembeli, `payments.amount` memakai **`amount`** (tagihan), sedangkan instruksi menampilkan `total_amount` yang harus dibayar. Penjelasan ini penting agar pemeriksaan jumlah di webhook tidak salah.

Metode yang dikenal di storefront: `qris`, `va_bni` → `bnia`, `va_bmri` → `bmri`. Metode lain jatuh ke `rail: "any"` dan pembeli memilih di halaman bayar hosted.

### Webhook

URL: `POST /api/v1/webhooks/doit` (daftar di portal doit.id → Developer). Header `PayBridge-Signature: t=<unix>,v1=<hex>` diverifikasi dengan HMAC-SHA256 atas `t + "." + rawBody` menggunakan `DOIT_WEBHOOK_SECRET` (Web Crypto di Worker). Signature salah ditolak 401.

| Event doit.id | Status internal |
|---|---|
| `payment.paid` | `paid` |
| `payment.expired` | `expired` |
| `refund.succeeded` | `refunded` |
| `webhook.test`, `invoice.created`, `payment.proof_uploaded`, `refund.failed`, lainnya | diabaikan (tetap dicatat, tidak mengubah status) |

Event dideduplikasi oleh `payment_events` (unique `provider + event_id`). Handler membalas 200 setelah event tercatat. Lihat [ADR 0012](decisions/0012-adapter-doit.md).

**Catatan penting:** doit.id bisa mengirim `payment.paid` **setelah** `payment.expired` untuk pembayaran yang terlambat (flag `bayar_telat`). State machine internal tidak mengizinkan `expired → paid`; event seperti ini akan diabaikan dengan alasan `invalid_transition` dan perlu keputusan manual (penuhi pesanan atau refund).

## Gateway sebagai plugin yang dipilih di UI

Adapter bawaan tetap dikompilasi di Worker, tetapi pemilik toko menentukan **mana yang aktif** lewat tab **Gateway** di admin ([ADR 0018](decisions/0018-gateway-pembayaran-sebagai-plugin.md)). Konfigurasi disimpan di `store_settings.metadata.paymentGateways`, bukan di kode. Beberapa gateway boleh aktif sekaligus; pembeli memilih metodenya.

| Endpoint | Keterangan |
|---|---|
| `GET /api/v1/payment-methods` | Metode dari gateway yang aktif, dipakai storefront |
| `GET /api/v1/admin/payment-gateways` | Daftar gateway + status kredensial |
| `PUT /api/v1/admin/payment-gateways` | Aktifkan/nonaktifkan dan urutkan gateway |

Checkout menolak provider yang tidak aktif dengan `400 provider_not_enabled`. Kredensial tidak pernah dikirim dari browser; UI hanya melihat status "siap/belum" dari `configKeys` tiap adapter. Setup wizard langkah 2 kini memilih beberapa gateway.

### Adapter `midtrans`

`apps/api/src/payments/midtrans.ts` memakai **Midtrans Snap**:

- `POST https://app.sandbox.midtrans.com/snap/v1/transactions` (atau `https://app.midtrans.com/...` bila `MIDTRANS_MODE=production`);
- Basic auth `base64(MIDTRANS_SERVER_KEY + ":")`;
- `transaction_details.order_id` = nomor pesanan, `gross_amount` = total server;
- respons `token` + `redirect_url` ditampilkan sebagai instruksi dan tautan pembayaran;
- `order_id` dipakai sebagai `providerRef` agar webhook bisa mencocokkan pembayaran.

Webhook `POST /api/v1/webhooks/midtrans` memverifikasi `SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)`. `settlement`/`capture` → `paid` (kecuali `fraud_status: CHALLENGE`), `expire` → `expired`, `cancel`/`deny` → `failed`, `refund` → `refunded`.

## Yang masih harus dibuat

- Peringatan di admin untuk event webhook dengan `amount_mismatch` dan `invalid_transition`.
- Adapter Xendit. Dokumentasi terbaru menyarankan **Payment Session** (`PAYMENT_LINK`) dengan verifikasi header `x-callback-token`;Invoice legacy sedang dimigrasikan.
- Plugin gateway eksternal via HTTP callback untuk gateway kustom tanpa deploy (perlu tinjauan SSRF).
