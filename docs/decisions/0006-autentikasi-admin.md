# 0006. Autentikasi admin memakai Better Auth di Worker

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Roadmap butuh autentikasi untuk admin sebelum CRUD produk dan pesanan. Kriterianya: berjalan di Cloudflare Workers + D1, tidak menambah layanan berbayar, tabel pengguna dikelola oleh rangkaian migrasi yang sama dengan tabel toko, dan cukup sederhana untuk pemilik toko non-teknis. Satu deployment melayani satu toko ([ADR 0002](0002-satu-toko-satu-deployment.md)), jadi tidak ada multi-tenant di sini.

## Keputusan

1. Memakai **Better Auth 1.7** dengan **Drizzle adapter** (`@better-auth/drizzle-adapter`, provider `sqlite`) yang diberi `createDb(env.DB)`. Tabel auth (`user`, `session`, `account`, `verification`, `two_factor`) ditulis di `packages/db/src/schema.ts` dan migrasinya dihasilkan oleh `drizzle-kit`, bukan oleh CLI Better Auth.
2. Instance auth dibuat **per-request** lewat `createAuth(env)`, karena binding D1 tidak boleh disimpan di module scope Worker.
3. Metode masuk hanya **email + kata sandi**. Plugin `admin`, `twoFactor`, dan reset kata sandi diaktifkan. Role default `admin` karena akun pertama adalah pemilik toko.
4. **Pendaftaran dibatasi satu akun**: route `/api/auth/sign-up/email` menolak permintaan bila tabel `user` sudah berisi baris. Admin berikutnya dibuat lewat endpoint plugin `admin/create-user`.
5. CORS memakai origin eksplisit dari `ADMIN_ORIGINS` dengan `credentials: true`, dan origin yang sama dimasukkan ke `trustedOrigins` Better Auth. Alamat IP pembaca dari header `cf-connecting-ip`.
6. Untuk sementara, email reset hanya dicetak di log Worker. Ini utang teknis yang harus diselesaikan sebelum produksi.

## Konsekuensi

- Positif: satu sistem migrasi, tidak ada database kedua, admin dan API memakai sesi cookie yang sama, 2FA dan manajemen pengguna tersedia tanpa kode khusus.
- Negatif: Better Auth membawa dependensi yang cukup besar untuk Worker, dan skema auth mengikuti versi Better Auth — setiap upgrade plugin perlu memeriksa ulang skema.
- Risiko: D1 tidak punya transaksi interaktif; jalur auth yang memakai transaksi adapter perlu diuji ulang saat upgrade. Saat ini alur daftar, masuk, reset, 2FA, dan manajemen pengguna sudah diuji di D1 lokal.
- Perlu dipantau: pengiriman email nyata, domain/origin produksi, dan kemungkinan pembatasan sign-up yang lebih fleksibel bila setup wizard ([roadmap](../../roadmap.md)) sudah ada.
