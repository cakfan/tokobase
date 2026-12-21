# Storefront

Aplikasi pembeli, dirender di server dengan Astro SSR pada Cloudflare Workers ([ADR 0002](decisions/0002-satu-toko-satu-deployment.md)). Storefront memakai **merek pemilik toko**, bukan Tokobase — nama "Toko Anda" di layout masih placeholder yang akan diambil dari pengaturan toko.

## Halaman

| Path | Isi |
|---|---|
| `/` | Katalog produk `active` beserta varian, diambil dari `GET /api/v1/products` |
| `/produk/:slug` | Detail, galeri gambar, pilihan varian, tombol tambah ke keranjang |
| `/keranjang` | Keranjang sisi klien + formulir checkout + struk pembayaran |

## Keranjang

Keranjang disimpan di `localStorage` browser dengan kunci `tokobase_cart` ([ADR 0011](decisions/0011-keranjang-sisi-klien.md)). Tiap baris menyimpan snapshot `variantId`, nama produk/varian, SKU, harga, jumlah, dan batas jumlah (`stock - reserved`). Pembeli bisa mengubah jumlah atau menghapus baris.

Harga di keranjang hanya perkiraan. **Total final dihitung ulang server** saat checkout dari harga varian di database.

## Checkout

Formulir di `/keranjang` mengirim:

```json
{
  "email": "pembeli@example.com",
  "phone": "081234567890",
  "paymentProvider": "manual",
  "items": [{ "variantId": "...", "quantity": 2 }]
}
```

ke `POST /api/v1/checkout`. Formulir juga mengirim `shippingAddress.city` (opsional) dan `paymentMethod` sesuai pilihan. Detail alur dan aturan stok ada di [checkout.md](checkout.md). Setelah berhasil, keranjang dikosongkan dan struk menampilkan nomor pesanan, subtotal, ongkos kirim, jumlah transfer, batas bayar, serta instruksi rekening/kode unik atau tautan halaman bayar. Ongkos kirim dan email dijelaskan di [shipping-email.md](shipping-email.md).

## Konfigurasi

`PUBLIC_API_URL` di `apps/storefront/.env` (lihat `.env.example`) menentukan alamat API. Default `http://localhost:8787`. Nilai ini juga dipakai client script untuk memanggil checkout dan menampilkan gambar dari `GET /api/media/:key`.

## Yang belum ada

- Pengaturan nama/logo toko dan tema dari pemilik toko.
- Keranjang tersimpan di server (lintas perangkat).
- Pencarian/filter katalog dan pagination.
- Halaman riwayat pesanan pembeli serta pembayaran ulang.
- Pengiriman/ongkos kirim (item 9 roadmap).
