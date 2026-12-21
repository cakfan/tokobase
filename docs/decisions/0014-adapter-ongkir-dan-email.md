# 0014. Adapter ongkos kirim dan notifikasi email

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Checkout sebelumnya memaksa ongkos kirim nol, dan pengiriman email tersebar di beberapa tempat (`console.info` di auth, tidak ada notifikasi pesanan). Tarif dan penyedia email bergantung pada pemilik toko, sehingga tidak boleh di-hardcode di core.

## Keputusan

1. Core hanya memuat kontrak `ShippingAdapter` dan `EmailAdapter` di `packages/core/src/shipping.ts` dan `notifications.ts`. Implementasi ada di `apps/api/src/shipping/` dan `apps/api/src/email/`.
2. Ongkos kirim dihitung sebelum reservasi stok, sehingga kegagalan adapter tidak mengubah stok. `orders.total` memasukkan ongkir; `orders.shipping_address` menyimpan alamat pembeli.
3. Adapter ongkir awal: `flat`, dengan tarif dan batas gratis dari env, keduanya integer rupiah.
4. Adapter email awal: `console` (default lokal) dan `resend` (butuh API key + alamat pengirim). Reset kata sandi, notifikasi pesanan dibuat, dan notifikasi pembayaran diterima memakai adapter yang sama.
5. Notifikasi dipanggil lewat callback opsional dari core (`notifyPaid`) atau dari route setelah checkout. Kegagalan pengiriman tidak membatalkan transaksi.

## Konsekuensi

- Positif: penambahan kurir/penyedia email baru tidak mengubah core, dan tidak ada token reset yang tercetak langsung di kode auth.
- Negatif: email bersifat best-effort — tidak ada antrean atau retry; kegagalan hanya tercatat di log.
- Risiko: konfigurasi env yang salah (tarif desimal, `EMAIL_FROM` kosong) baru terlihat saat checkout/email pertama. Nilai ongkir divalidasi sebagai integer rupiah.
- Perlu dipantau: biaya Resend di luar free tier dan kebutuhan akan template/localization bila toko melayani banyak bahasa.
