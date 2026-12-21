## Ringkasan

<!-- Apa yang berubah dan mengapa. Hubungkan issue, mis. Closes #12. -->

## Perubahan

-

## Review sebelum commit

- [ ] `bun run review` dijalankan dan lolos
- [ ] Diff dibaca ulang baris per baris; tidak ada file yang tidak sengaja ikut
- [ ] Checklist manual dari `bun run review` sudah dipastikan

## Pengujian

- [ ] `bun run typecheck`
- [ ] `bun run build`
- [ ] `bun run db:migrate:local` (bila skema berubah; sertakan nama migrasi)
- [ ] Alur utama diuji manual (jelaskan singkat)

## Dokumentasi

- [ ] `docs/` diperbarui bila perlu
- [ ] ADR baru ditambahkan bila ada keputusan arsitektur
- [ ] `docs/roadmap.md` ditandai selesai bila item roadmap terselesaikan
- [ ] Daftar "Yang belum ada" di `AGENTS.md` diperbarui bila perlu

## Aturan proyek

- [ ] Tidak ada rahasia, token, atau data pribadi di diff
- [ ] Input divalidasi dengan Zod dari `@tokobase/shared` di batas API
- [ ] Perubahan status pesanan/pembayaran lewat `packages/core/src/state-machine.ts`
- [ ] Kode tetap kompatibel dengan Workers (tanpa `fs`/`child_process`)

## Catatan reviewer

<!-- Hal yang perlu diperhatikan, risiko, atau utang teknis. -->
