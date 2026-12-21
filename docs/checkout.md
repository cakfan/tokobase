# Checkout dan reservasi stok

Checkout dibuat di server: klien hanya mengirim daftar varian + jumlah, bukan harga. Logikanya ada di `packages/core/src/checkout.ts`; route API hanya memvalidasi dan memanggilnya ([ADR 0008](decisions/0008-reservasi-stok-d1.md)).

## Endpoint

`POST /api/v1/checkout` (publik, tidak butuh sesi admin).

```json
{
  "email": "pembeli@example.com",
  "phone": "081234567890",
  "items": [
    { "variantId": "...", "quantity": 2 },
    { "variantId": "...", "quantity": 1 }
  ],
  "paymentProvider": "manual",
  "paymentMethod": "bank_transfer"
}
```

Skema Zod: `checkoutSchema` di `@tokobase/shared`. `phone` opsional; `quantity` integer 1–999; `items` minimal satu entri.

## Alur di server

1. Varian yang sama digabungkan (duplikat di keranjang dijumlahkan).
2. Semua varian diambil dalam **satu query**. Varian tidak ditemukan → 404.
3. Subtotal dihitung dari `price * quantity` di server. `shippingCost = 0`, `discountTotal = 0`, `total = subtotal`. Semua integer rupiah.
4. Stok ditahan dengan `UPDATE … SET reserved = reserved + qty WHERE id = ? AND stock - reserved >= qty`. Bila ada yang gagal, stok yang sudah ditahan dikembalikan dan checkout ditolak (409).
5. Pesanan, `order_items` (snapshot SKU/nama/harga), `order_events`, dan baris `payments` dibuat dalam satu `db.batch`. Bila batch gagal, stok dikembalikan.
6. Pesanan dibuat dengan status `awaiting_payment`; pembayaran dengan status `pending` dan `amount = total`. Keduanya adalah **status awal**, bukan transisi — perubahan berikutnya wajib lewat `packages/core/src/state-machine.ts`.

Respons 201 berisi `orderId`, `orderNumber`, `total`, `expiresAt`, `paymentId`, dan status. Nomor pesanan berbentuk `INV-YYYYMMDD-XXXXXX` (enam hex acak, unik secara praktis).

## Batas waktu dan stok

- Batas bayar default **15 menit** sejak checkout (`orders.expires_at`, `payments.expires_at`).
- `reserved` adalah stok yang ditahan pesanan belum dibayar; `stock` adalah stok fisik. Stok tersedia = `stock - reserved`.
- **Cron pengosongan belum ada** (roadmap item 5), jadi reservasi yang kedaluwarsa belum dikembalikan otomatis. Ini utang teknis yang harus diselesaikan sebelum checkout dipakai produksi.

## Error

| Kode | HTTP | Arti |
|---|---|---|
| `invalid_input` | 400 | Body gagal validasi Zod |
| `variant_not_found` | 404 | Ada `variantId` yang tidak ada |
| `out_of_stock` | 409 | Stok tidak mencukupi saat reservasi |
| `internal_error` | 400 | Gagal membuat pesanan; stok sudah dikembalikan |

## Yang belum ada

- Keranjang persisten / endpoint `/api/v1/cart`.
- Cron kedaluwarsa yang membatalkan pesanan dan melepas `reserved`.
- Adapter pembayaran konkret: `paymentProvider` saat ini hanya disimpan di baris `payments`; instruksi transfer dan konfirmasi admin ada di roadmap item 4.
- Admin daftar/detail pesanan (item 7) dan storefront checkout (item 6).
- Ongkos kirim dan kupon (item 9).
