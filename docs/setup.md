# Setup wizard

Setelah akun admin pertama dibuat ([authentication.md](authentication.md)), admin diarahkan ke wizard sebelum dashboard tersedia. Tujuannya: mengisi identitas toko dan memilih provider pembayaran tanpa harus mengedit kode.

## Alur

1. **Identitas toko** — nama toko dan mata uang (IDR, tetap).
2. **Pembayaran** — pilih satu atau beberapa gateway (`manual`, `doit`, `midtrans`). Wizard menampilkan status kredensial dari variabel lingkungan, lalu menyimpan pilihan lewat `PUT /api/v1/admin/payment-gateways`.
3. **Ongkir & email** — merangkum tarif ongkir dan penyedia email yang aktif.
4. **Selesai** — menyimpan pengaturan ke tabel `store_settings` dan menandai `setup_completed_at`.

Nama toko dipakai storefront (header, judul halaman, footer) lewat `GET /api/v1/setup/store`.

## Endpoints

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/v1/setup/status` | `{ completed, hasSettings }` |
| GET | `/api/v1/setup/config` | Status konfigurasi lingkungan (tanpa nilai rahasia) |
| GET | `/api/v1/setup/store` | Nama toko dan mata uang untuk storefront |
| GET | `/api/v1/admin/settings` | Pengaturan toko (butuh sesi admin) |
| PUT | `/api/v1/admin/settings` | Simpan pengaturan + tandai setup selesai |

## Batasan

- **Rahasia tetap di lingkungan deployment**, bukan di database. Wizard hanya menampilkan statuses `terkonfigurasi / belum`, tidak menerima API key atau kata sandi.
- Wizard tidak mengubah `wrangler.jsonc`, membuat D1/R2, atau menjalankan migrasi. Itu sudah dilakukan lewat `bun run deploy` ([deployment.md](deployment.md)).
- Mata uang saat ini hanya IDR, sesuai aturan uang integer rupiah.
- Wizard bisa diulang lewat pengaturan admin bila nama toko/provider ingin diubah.

Lihat [ADR 0015](decisions/0015-setup-wizard.md).
