# Alur kerja

Tujuan: setiap perubahan punya alasan yang tercatat, bisa diverifikasi, dan dokumentasinya ikut berjalan. Ini pedoman untuk kontributor maupun pemilik toko yang memodifikasi kode.

## Siklus satu perubahan

1. **Issue** — satu item kerja = satu issue. Pakai template di `.github/ISSUE_TEMPLATE/` (fitur, bug, dokumentasi). Tulis kriteria selesai yang bisa diverifikasi.
2. **Branch** — buat branch dari `main` dengan nama `feat/<nomor>-<ringkasan>`, `fix/...`, atau `docs/...`. `main` selalu siap di-deploy.
3. **Commit** — kecil dan fokus. Format `type: ringkasan` dalam bahasa Inggris (`feat`, `fix`, `docs`, `refactor`, `chore`). Lihat [conventions.md](conventions.md).
4. **Push + PR** — push branch, buka pull request, isi template `.github/pull_request_template.md`. Boleh dibuka sebagai draft sebelum selesai.
5. **CI** — `.github/workflows/ci.yml` menjalankan `bun install --frozen-lockfile`, `bun run typecheck`, dan `bun run build` pada setiap push ke `main` dan setiap PR. Merge hanya bila hijau.

## Definisi selesai

Sebelum PR dianggap siap, centang checklist di template PR. Ringkasnya:

- `bun run typecheck` dan `bun run build` lolos.
- Bila mengubah skema: `bun run db:generate`, commit file migrasi, `bun run db:migrate:local` berhasil.
- Dokumentasi di `docs/` ikut diperbarui di commit yang sama.
- Keputusan arsitektur baru dicatat sebagai ADR di `docs/decisions/`.
- `docs/roadmap.md` dan daftar "Yang belum ada" di `AGENTS.md` disesuaikan.
- Tidak ada rahasia atau data pribadi di diff.

## Label yang dipakai

`type:feature`, `type:bug`, `docs`, `area:api`, `area:admin`, `area:storefront`. Cukup itu; tambahkan label baru hanya bila benar-benar dipakai berulang.

## Dokumentasi sebagai sumber kebenaran

| File | Diperbarui saat |
|---|---|
| `docs/roadmap.md` | item selesai atau urutan berubah |
| `docs/architecture.md` | komponen/alamat data berubah |
| `docs/database.md` | tabel, kolom, atau konvensi skema berubah |
| `docs/authentication.md` | alur login/sesi/2FA berubah |
| `docs/payments.md` | adapter, state machine, atau webhook berubah |
| `docs/decisions/` | ada keputusan yang sulit dibatalkan |
| `AGENTS.md` | aturan atau daftar "yang belum ada" berubah |

Aturan penting: **perubahan kode dan dokumentasinya masuk dalam commit yang sama**, bukan menyusul belakangan.

## Rilis

Beri tag ringan (`v0.1.0`, `v0.2.0`, ...) pada titik yang sudah bisa dipakai, lalu tulis catatan perubahan singkat di GitHub Release. Belum perlu proses rilis berat pada tahap awal.

## Pengamanan cabang

Sudah aktif untuk `main` (diterapkan lewat `gh api`, bukan lewat file repo):

- wajib pull request sebelum merge, dengan jumlah approval minimal 0 (cocok untuk satu pengelola);
- wajib status check `typecheck + build` hijau dan branch harus up-to-date dengan `main` (`strict`);
- berlaku juga untuk admin; force push dan penghapusan branch dinonaktifkan.

Konsekuensinya, setiap perubahan di `main` — termasuk oleh pemilik toko — harus lewat branch dan PR. Aturan ini hanya bisa diubah lewat GitHub UI atau `gh api`; file di repo tidak bisa mengaturnya.

## Push pertama

```bash
git push -u origin main
```
