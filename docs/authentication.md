# Autentikasi admin

Autentikasi memakai [Better Auth](https://www.better-auth.com) 1.7 dengan Drizzle adapter ke D1. Karena satu toko = satu deployment ([ADR 0002](decisions/0002-satu-toko-satu-deployment.md)), yang diautentikasi adalah **pemilik/Admin toko**, bukan pelanggan. Akun pelanggan belum ada.

Keputusan arsitektur: [ADR 0006](decisions/0006-autentikasi-admin.md).

## Yang tersedia

- Masuk dan daftar dengan email + kata sandi (minimal 8 karakter).
- **Pendaftaran hanya untuk akun pertama.** Setelah ada satu pengguna, `POST /api/auth/sign-up/email` ditolak (403). Akun pertama otomatis berperan `admin`.
- Sesi berbasis cookie `HttpOnly`, `SameSite=Lax`; masa berlaku 7 hari dan diperbarui setelah 1 hari.
- Plugin `admin`: melihat pengguna, menambah pengguna, memblokir/membuka blokir. Endpoint di bawah `/api/auth/admin/*` hanya untuk berperan `admin`.
- Plugin `twoFactor`: 2FA TOTP (authenticator app) + kode cadangan, bisa diaktifkan/dinonaktifkan dari halaman Keamanan.
- Permintaan dan reset kata sandi. Sesi lama dicabut setelah reset.
- Route `/api/v1/admin/me` dilindungi sesi; mengembalikan data pengguna yang sedang masuk.

## Endpoint utama

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/auth/status` | `{ signUpOpen }`, dipakai UI untuk menyembunyikan formulir daftar |
| POST | `/api/auth/sign-up/email` | Daftar (hanya bila belum ada pengguna) |
| POST | `/api/auth/sign-in/email` | Masuk |
| POST | `/api/auth/sign-out` | Keluar |
| GET | `/api/auth/get-session` | Sesi saat ini |
| POST | `/api/auth/request-password-reset` | Minta tautan reset |
| POST | `/api/auth/reset-password` | Set kata sandi baru dengan token |
| POST | `/api/auth/two-factor/enable` | Mulai pendaftaran TOTP (butuh kata sandi) |
| POST | `/api/auth/two-factor/verify-totp` | Verifikasi kode TOTP |
| POST | `/api/auth/two-factor/disable` | Nonaktifkan 2FA |
| GET | `/api/auth/admin/list-users` | Daftar pengguna (admin) |
| POST | `/api/auth/admin/create-user` | Tambah pengguna (admin) |
| GET | `/api/v1/admin/me` | Profil pengguna yang masuk |

Daftar lengkap mengikuti [API Better Auth](https://www.better-auth.com/docs).

## Konfigurasi

`apps/api/src/auth.ts` membuat instance Better Auth **per-request** karena binding D1 (`env.DB`) tidak bisa disimpan di module scope Worker.

Variabel/rahasia di `apps/api/.dev.vars` (lokal) atau `bunx wrangler secret put <NAMA>` (produksi):

| Nama | Wajib | Keterangan |
|---|---|---|
| `BETTER_AUTH_SECRET` | ya | Minimal 32 karakter. Buat dengan `openssl rand -base64 32`. Jangan di-commit. |
| `BETTER_AUTH_URL` | ya | URL publik Worker, mis. `http://localhost:8787`. Dipakai untuk cookie dan tautan reset. |
| `ADMIN_ORIGINS` | disarankan | Daftar origin SPA admin yang diizinkan, dipisah koma. Default `http://localhost:5173`. Dipakai CORS dan `trustedOrigins`. |

Di produksi, arahkan `ADMIN_ORIGINS` ke domain admin toko dan set `BETTER_AUTH_URL` ke domain Worker API.

## Pengiriman email

`sendResetPassword` sekarang memakai adapter email yang sama dengan notifikasi lain ([shipping-email.md](shipping-email.md)). Secara default adapter `console` hanya mencetak email ke log Worker — itu **tidak boleh diandalkan di produksi** karena tautan reset mengandung token. Set `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + `EMAIL_FROM` sebelum deploy.

## Skema dan migrasi

Tabel `user`, `session`, `account`, `verification`, dan `two_factor` ditambahkan ke `packages/db/src/schema.ts` bersama tabel toko, lalu dikelola oleh satu rangkaian migrasi Drizzle (`0001_...sql`). Kolom `role`, `banned`, `ban_reason`, `ban_expires`, `impersonated_by`, dan `two_factor_enabled` berasal dari plugin. Jangan mengubah nama kolom hanya di satu sisi (skema vs konfigurasi plugin).

## UI admin

`apps/admin/src/auth-client.ts` memakai `better-auth/react` plus `adminClient` dan `twoFactorClient`. Halaman masuk/daftar/lupa sandi/reset/verifikasi ada di `components/AuthScreen.tsx`; pengelolaan pengguna dan 2FA ada di `components/Dashboard.tsx`. Semua gaya memakai token dari `brand/tokens.css`.

Jika SPA admin di-deploy di origin lain, set `VITE_API_URL` saat build ke origin API (tanpa trailing slash).
