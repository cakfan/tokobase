# Roadmap

Centang item saat selesai dan perbarui dokumen terkait.

## Selesai

- [x] Skema database inti (produk, varian, pesanan, pembayaran, event webhook, audit log)
- [x] State machine pesanan dan pembayaran
- [x] Kontrak adapter pembayaran dan handler webhook idempoten
- [x] Kerangka monorepo (api, admin, storefront, db, core, shared); typecheck dan build lolos
- [x] Migrasi awal dan D1 lokal berjalan
- [x] Nama proyek: Tokobase (scope paket `@tokobase/*`), lihat ADR 0004
- [x] Identitas visual: logo, palet, tipografi, brand guideline (ADR 0005, `docs/brand-guideline.md`)
- [x] Autentikasi admin: Better Auth + D1, akun pertama saja, 2FA, reset sandi, manajemen pengguna (ADR 0006, `docs/authentication.md`)
- [x] CRUD produk dan varian (API + admin) + upload gambar ke R2 (ADR 0007, `docs/catalog.md`)
- [x] Checkout: total dihitung server, pesanan dibuat, stok direservasi (ADR 0008, `docs/checkout.md`)
- [x] Adapter pembayaran `manual` + endpoint konfirmasi admin (ADR 0009, `docs/payments.md`)
- [x] Cron kedaluwarsa: batalkan pesanan dan lepas stok (ADR 0010, `docs/cron.md`)
- [x] Storefront: katalog, detail produk, keranjang, checkout (ADR 0011, `docs/storefront.md`)
- [x] Admin: daftar/detail pesanan dan ubah status lewat state machine (`docs/orders.md`)
- [x] Adapter doit.id (API native + webhook bertanda tangan) (ADR 0012, `docs/payments.md`)
- [x] Ongkos kirim (adapter) dan notifikasi email (ADR 0014, `docs/shipping-email.md`)
- [x] Setup wizard dan tombol Deploy to Cloudflare (ADR 0015, `docs/setup.md`)
- [x] Sistem tema (sections + blocks) dan editor layout (ADR 0016, `docs/theming.md`)
- [x] Hooks/event untuk plugin (ADR 0017, `docs/plugins.md`)
- [x] Gateway pembayaran sebagai plugin: pilih aktif di admin, Midtrans ditambahkan (ADR 0018, `docs/payments.md`)

## Berikutnya (urutan disarankan)

1. [x] Autentikasi admin (Better Auth) + tabel pengguna — selesai, lihat bagian Selesai
2. [x] CRUD produk dan varian (API + admin) + upload gambar ke R2 — selesai, lihat bagian Selesai
3. [x] Checkout: hitung total di server, buat pesanan, **reservasi stok** — selesai, lihat bagian Selesai
4. [x] Adapter pembayaran `manual` + endpoint konfirmasi admin — selesai, lihat bagian Selesai
5. [x] Cron kedaluwarsa: batalkan pesanan, lepas stok — selesai, lihat bagian Selesai
6. [x] Storefront: katalog, detail produk, keranjang, checkout — selesai, lihat bagian Selesai
7. [x] Admin: daftar dan detail pesanan, ubah status lewat state machine — selesai, lihat bagian Selesai
8. [x] Adapter doit.id (atau gateway lain) — selesai, lihat bagian Selesai
9. [x] Ongkos kirim (adapter), notifikasi email — selesai, lihat bagian Selesai
10. [x] Setup wizard dan tombol Deploy to Cloudflare — selesai, lihat bagian Selesai
11. [x] Sistem tema (sections + blocks) dan editor layout — selesai, lihat bagian Selesai
12. [x] Hooks/event untuk plugin — selesai, lihat bagian Selesai

## Pertanyaan terbuka

- Lisensi kode (MIT/Apache-2.0/AGPL?) dan kebijakan pemakaian nama/logo (merek dagang, aturan untuk fork).
- Pemeriksaan merek (PDKI) dan pengamanan domain, organisasi GitHub, scope npm `@tokobase`.
- Sistem akun pelanggan vs checkout tamu saja pada MVP.
- Pencarian produk: SQLite FTS5 cukupkah?
- Apakah perlu Durable Object untuk stok sejak awal, atau transaksi `batch` cukup?
- Bahasa dokumentasi: hanya Indonesia, atau tambah Inggris agar kontributor global bisa ikut? (lihat ADR 0001)
