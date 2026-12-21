# 0017. Hook/event plugin di dalam proses, bukan antrean

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Fitur lanjutan perlu bereaksi terhadap kejadian domain (pesanan dibuat, dibayar, status berubah, produk diubah) tanpa menyentuh route inti. Cloudflare Workers free tier punya CPU per request sangat kecil, dan D1 tidak menyediakan antrean bawaan.

## Keputusan

1. Event didefinisikan sebagai tipe tersatukan di `packages/core/src/events.ts`. Core hanya memancarkan lewat callback `onEvent`/`dispatchEvent`, tidak mengimpor plugin.
2. Plugin didaftarkan di `apps/api/src/plugins/registry.ts` dan dijalankan berurutan oleh `emitEvents`.
3. Error plugin diisolasi: gagal satu plugin tidak membatalkan transaksi atau plugin lain.
4. Dua plugin bawaan: `event-log` (100 event terakhir di `store_settings.metadata.eventLog`) dan `logger` (log Worker).
5. Tidak ada antrean, retry, atau eksekusi lintas request pada tahap ini.

## Konsekuensi

- Positif: titik ekstensi jelas tanpa mengubah route, dan riwayat event bisa dilihat di admin.
- Negatif: plugin menambah waktu request; plugin yang lambat langsung terasa bagi pengguna.
- Risiko: event log read-modify-write bisa kehilangan entri bila banyak event bersamaan; ini bukan pengganti `order_events`.
- Perlu dipantau: biaya CPU saat jumlah plugin bertambah, dan kebutuhan akan Queue/Durable Object bila plugin perlu retry atau kerja berat.
