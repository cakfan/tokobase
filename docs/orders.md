# Pesanan di admin

Admin melihat pesanan, detailnya, dan mengubah status lewat aturan yang sama dengan webhook dan cron (`packages/core/src/state-machine.ts`). Tidak ada penulisan kolom `status` langsung dari route.

## Endpoint

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/admin/orders` | Daftar pesanan terbaru, maks. 100; filter `?status=` opsional |
| GET | `/api/v1/admin/orders/:id/transitions` | Status saat ini + daftar status tujuan yang diizinkan |
| GET | `/api/v1/admin/orders/:id` | Detail: pesanan, item, pembayaran, dan riwayat status |
| POST | `/api/v1/admin/orders/:id/status` | Ubah status, body `{ "status": "processing", "reason": "catatan" }` |

Semua butuh sesi admin.

## Aturan transisi

```
awaiting_payment -> paid | cancelled
paid             -> processing | refunded | cancelled
processing       -> shipped | refunded | cancelled
shipped          -> completed | refunded
completed        -> refunded
cancelled, refunded = terminal
```

Transisi yang tidak diizinkan ditolak `409 invalid_transition`. Status terminal tidak bisa diubah lagi.

## Yang terjadi saat perubahan status

1. `transitionOrder` di `packages/core/src/orders.ts` memuat pesanan dan memanggil `canTransitionOrder`.
2. UPDATE pesanan memakai guard `WHERE id = ? AND status = <status lama>` dan **diklaim lebih dulu** dengan `returning()`. Hanya request yang benar-benar mengubah status yang boleh menulis event; transisi ganda ditolak. Lihat [ADR 0013](decisions/0013-claim-then-act-untuk-konkurensi.md).
3. Satu baris `order_events` ditulis dengan `from_status`, `to_status`, actor `admin:<userId>`, dan alasan.
4. Bila status tujuan `refunded`, pembayaran terkait juga diubah ke `refunded` bila transisinya diizinkan.
5. Semua perubahan dijalankan dalam satu `db.batch`.

Perubahan status tidak mengubah stok: stok dilepas saat pembayaran dikonfirmasi ([payments.md](payments.md)) atau saat cron membatalkan pesanan kedaluwarsa ([cron.md](cron.md)).

## UI admin

Tab **Pesanan** menampilkan daftar dengan filter status. Memilih nomor pesanan menampilkan item, pembayaran, riwayat status, dan formulir perubahan status. Daftar status tujuan diambil dari endpoint `transitions`, sehingga UI tidak menduplikasi aturan.

## Yang belum ada

- Filter/pencarian lanjutan (email, rentang tanggal, nomor) dan pagination.
- Aksi massal, cetak invoice, dan pengiriman ulang notifikasi.
- Pembatalan dengan pengembalian dana otomatis ke gateway (belum ada gateway selain manual).
