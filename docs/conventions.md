# Konvensi

## Kode

- TypeScript strict; hindari `any`.
- Nama variabel dan komentar kode dalam bahasa Inggris. Teks UI dan dokumentasi dalam bahasa Indonesia.
- Validasi input di batas sistem dengan Zod (`@tokobase/shared`).
- Uang integer rupiah; format tampilan lewat `formatRupiah`, bukan untuk perhitungan.
- Kode harus kompatibel dengan Workers (tanpa API khusus Node).

## Struktur

- Logika bisnis di `packages/core`; route API tipis.
- Satu adapter per provider di `apps/api/src/payments/`.
- Paket internal diekspor sebagai source TS, tanpa build step.

## Git

- Commit kecil, format `type: ringkasan` (`feat`, `fix`, `docs`, `refactor`, `chore`).
- Perubahan skema selalu disertai file migrasi.
- Perubahan yang memengaruhi dokumen di `docs/` memperbaruinya di commit yang sama.

## Dokumentasi

- Semua di `docs/`, Markdown, bahasa Indonesia.
- Keputusan arsitektur dicatat sebagai ADR di `docs/decisions/` (format di `docs/decisions/0000-template.md`). ADR yang sudah diterima tidak diedit isinya; buat ADR baru yang menggantikannya.
- Jangan menulis klaim yang belum benar. Tandai yang masih rencana sebagai "rencana".
