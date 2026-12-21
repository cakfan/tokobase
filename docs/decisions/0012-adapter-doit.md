# 0012. Integrasi doit.id memakai API native dan webhook bertanda tangan

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Setelah adapter manual, roadmap meminta gateway kedua. doit.id menyediakan QRIS dan VA lewat satu API, tanpa langganan bulanan, serta mode kompat Duitku/Xendit. Dokumentasi dapat berubah, jadi integrasi baru sebaiknya memakai API native. Kredensial milik pemilik toko dan tidak boleh masuk repo.

## Keputusan

1. Adapter `doit` memakai `POST https://pay.doit.id/v1/payments` dengan `Authorization: Bearer` dan `Idempotency-Key` = ID pembayaran internal.
2. `reference` memakai nomor pesanan; `providerRef` menyimpan `id` payment doit.id.
3. `payments.amount` memakai `amount` dari respons doit.id, bukan `total_amount`, karena webhook mencocokkan `amount` dan biaya customer mengubah `total_amount`. `total_amount` tetap ditampilkan di instruksi pembayaran.
4. Webhook `PayBridge-Signature` diverifikasi dengan HMAC-SHA256 (`t + "." + rawBody`) memakai Web Crypto, tanpa library Node. Perbandingan dilakukan constant-time.
5. Event yang tidak mengubah status (`webhook.test`, `proof_uploaded`, dll.) dinormalisasi dengan `status: null` dan hanya dicatat di `payment_events`.
6. `DOIT_API_KEY` dan `DOIT_WEBHOOK_SECRET` diisi lewat secret deployment; tidak ada nilai contoh yang bisa dipakai produksi di repo.

## Konsekuensi

- Positif: pembeli bisa memilih QRIS/VA, pembayaran dikonfirmasi otomatis lewat webhook idempoten, dan tidak ada kode spesifik provider di `packages/core`.
- Negatif: butuh kredensial dan webhook URL yang dikonfigurasi di portal doit.id; sandbox harus diuji sebelum live.
- Risiko: doit.id dapat mengirim `payment.paid` setelah `payment.expired` (`bayar_telat`). State machine internal menolak transisi itu, sehingga kasus tersebut sengaja diabaikan dan butuh penanganan manual.
- Perlu dipantau: perubahan tarif/batas VA, status rel (`GET /v1/status`), dan kebijakan refund. docs/payments.md merangkum perilaku yang dipakai.
