# Ongkos kirim dan notifikasi email

Kedua fasilitas memakai pola adapter: core hanya mendefinisikan kontrak (`packages/core/src/shipping.ts`, `packages/core/src/notifications.ts`), implementasinya ada di `apps/api` ([ADR 0014](decisions/0014-adapter-ongkir-dan-email.md)).

## Ongkos kirim

Adapter terdaftar di `apps/api/src/shipping/registry.ts`. Saat ini ada satu:

| Provider | Perilaku |
|---|---|
| `flat` | Tarif tetap `SHIPPING_FLAT_RATE` rupiah. Bila subtotal ≥ `SHIPPING_FREE_THRESHOLD`, ongkir menjadi 0. Default 0 bila belum diisi. |

Checkout menerima `shippingProvider` (opsional, default `flat`) dan `shippingAddress` opsional berisi `city`, `province`, `postalCode`. Core memanggil adapter **sebelum** reservasi stok; kegagalan kalkulasi menggagalkan checkout tanpa menyentuh stok.

`orders.shipping_address` menyimpan alamat yang dikirim pembeli. Respons checkout berisi `shipping: { cost, label }`, dan `orders.total` = subtotal + ongkos kirim.

Adaptor baru tinggal dibuat satu file di `apps/api/src/shipping/` lalu didaftarkan — tidak ada perubahan di core.

## Notifikasi email

| Provider | Konfigurasi | Perilaku |
|---|---|---|
| `console` (default) | — | Mencetak email ke log Worker. Untuk lokal. |
| `resend` | `RESEND_API_KEY`, `EMAIL_FROM` | Mengirim lewat `POST https://api.resend.com/emails`. |

Pilih lewat `EMAIL_PROVIDER=resend` di `.dev.vars` atau secret deployment.

Email yang dikirim:

1. **Pesanan dibuat** — setelah checkout berhasil, ke `customerEmail`; berisi nomor pesanan, subtotal, ongkir, jumlah transfer, instruksi pembayaran, dan batas bayar.
2. **Pembayaran diterima** — setelah konfirmasi admin atau webhook `payment.paid` benar-benar mengubah status; ke email pesanan.
3. **Reset kata sandi** — memakai adapter email yang sama, sehingga tidak ada lagi pencetakan token langsung di kode auth.

Kegagalan pengiriman **tidak menggagalkan** checkout atau konfirmasi pembayaran; error hanya dicatat di log. Artinya notifikasi bersifat best-effort, bukan sumber kebenaran.

## Konfigurasi lokal

Tambahkan di `apps/api/.dev.vars` (lihat `.dev.vars.example`):

```env
SHIPPING_FLAT_RATE=15000
SHIPPING_FREE_THRESHOLD=200000
EMAIL_PROVIDER=console
# EMAIL_PROVIDER=resend
# RESEND_API_KEY=
# EMAIL_FROM=nama@domain.toko
```

Semua angka ongkir adalah integer rupiah. Wrangler membaca `.dev.vars` saat start — restart dev server setelah mengubahnya.

## Yang belum ada

- Tarif ongkir per wilayah/kurir dari penyedia ekspedisi.
- Template HTML dan preferensi bahasa pelanggan.
- Riwayat/status pengiriman email di admin serta retry otomatis.
- Email untuk perubahan status pesanan selain pembayaran.
