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

Skema Zod: `checkoutSchema` di `@tokobase/shared`. `phone` opsional; `quantity` integer 1–999; `items` minimal satu entri. `paymentProvider` harus terdaftar di `apps/api/src/payments/registry.ts` (saat ini: `manual`), kalau tidak ditolak 400 `unknown_provider`.

## Alur di server

1. Varian yang sama digabungkan (duplikat di keranjang dijumlahkan).
2. Semua varian diambil dalam **satu query**. Varian tidak ditemukan → 404.
3. Subtotal dihitung dari `price * quantity` di server. `shippingCost = 0`, `discountTotal = 0`, `total = subtotal`. Semua integer rupiah.
4. Stok ditahan dengan `UPDATE … SET reserved = reserved + qty WHERE id = ? AND stock - reserved >= qty`. Bila ada yang gagal, stok yang sudah ditahan dikembalikan dan checkout ditolak (409).
5. Adapter provider dipanggil lewat callback `preparePayment` sebelum baris dibuat. Core tidak tahu aturan provider; adapter boleh mengubah `amount` (mis. manual menambah kode unik) dan memberi `instructions`.
6. Pesanan, `order_items` (snapshot SKU/nama/harga), `order_events`, dan baris `payments` dibuat dalam satu `db.batch`. Bila adapter maupun batch gagal, stok dikembalikan.
7. Pesanan dibuat dengan status `awaiting_payment`; pembayaran dengan status `pending`. Keduanya adalah **status awal**, bukan transisi — perubahan berikutnya wajib lewat `packages/core/src/state-machine.ts`.

`orders.total` adalah total barang; `payments.amount` adalah jumlah tepat yang harus dibayar (bisa berbeda karena kode unik). Respons 201 berisi `orderId`, `orderNumber`, `total`, `expiresAt`, `paymentId`, status, dan objek `payment` berisi `amount`, `providerRef`, `paymentUrl`, serta `instructions`. Nomor pesanan berbentuk `INV-YYYYMMDD-XXXXXX` (enam hex acak, unik secara praktis).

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
| `unknown_provider` | 400 | `paymentProvider` belum terdaftar |
| `payment_failed` | 502 | Adapter gagal menyiapkan pembayaran; stok dikembalikan |
| `internal_error` | 400 | Gagal membuat pesanan; stok sudah dikembalikan |

## Yang belum ada

- Keranjang persisten / endpoint `/api/v1/cart`.
- Cron kedaluwarsa yang membatalkan pesanan dan melepas `reserved`.
- Gateway pembayaran lain (doit.id, dll). Adapter `manual` sudah ada ([payments.md](payments.md)).
- Admin daftar/detail pesanan (item 7) dan storefront checkout (item 6).
- Ongkos kirim dan kupon (item 9).
