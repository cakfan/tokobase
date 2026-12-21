# Hooks/event untuk plugin

Plugin bereaksi terhadap kejadian domain tanpa mengubah alur bisnis. Kontraknya ada di `packages/core/src/events.ts`; implementasi dan pendaftaran ada di `apps/api/src/plugins/`.

## Event yang dipancarkan

| Event | Dipicu dari |
|---|---|
| `order.created` | checkout berhasil |
| `order.paid` | konfirmasi pembayaran admin atau webhook `payment.paid` |
| `order.status_changed` | perubahan status pesanan di admin |
| `order.expired` | cron kedaluwarsa membatalkan pesanan |
| `product.created` / `product.updated` / `product.deleted` | CRUD produk di admin |

## Kontrak

```ts
interface Plugin<Env> {
  name: string;
  handle(event: DomainEvent, env: Env): Promise<void> | void;
}
```

`emitEvents` menjalankan semua plugin berurutan. Satu plugin yang melempar error hanya dicatat di log dan **tidak** menggagalkan plugin lain maupun transaksi yang memicu event.

## Plugin bawaan

- **event-log** — menyimpan 100 event terakhir di `store_settings.metadata.eventLog` (lihat tab **Event** di admin).
- **logger** — mencatat event ke log Worker untuk debugging.

Endpoint admin: `GET /api/v1/admin/settings/events`.

## Menambah plugin

1. Buat `apps/api/src/plugins/<nama>.ts` yang mengekspor objek bertipe `Plugin<Env>`.
2. Daftarkan di `apps/api/src/plugins/registry.ts`.
3. Tambah tipe event baru di `packages/core/src/events.ts` bila belum ada, lalu panggil `dispatchEvent(env, event)` dari route/core yang sesuai.

Plugin tidak boleh menulis kolom status langsung; gunakan state machine seperti kode lain. Data tambahan plugin masuk `metadata` JSON ([ADR 0008](decisions/0008-reservasi-stok-d1.md), [ADR 0017](decisions/0017-hook-event-plugin.md)).

## Batasan

- Plugin berjalan di dalam request yang sama; plugin berat bisa menambah latency. Jangan memproses gambar/PDF di sini.
- Tidak ada antrean atau retry otomatis untuk plugin yang gagal.
- Event log adalah audit ringan, bukan sistem audit penuh; `order_events` tetap catatan resmi perubahan status pesanan.
- Belum ada plugin eksternal yang dikirim lewat HTTP webhook atau konfigurasi UI.

Lihat [ADR 0017](decisions/0017-hook-event-plugin.md).
