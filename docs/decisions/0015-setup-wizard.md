# 0015. Setup wizard dan tombol Deploy to Cloudflare

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

Pemilik toko sasaran adalah UMKM non-teknis. Setelah deploy, mereka perlu mengisi identitas toko dan memilih provider pembayaran tanpa menyunting kode. Di sisi lain, Cloudflare menyediakan tombol *Deploy to Cloudflare*, tetapi dokumentasinya menyatakan monorepo belum didukung penuh.

## Keputusan

1. Setup wizard berjalan di admin setelah akun pertama dibuat, sebelum dashboard. Statusnya disimpan di tabel baru `store_settings` (satu baris dengan id `store`) berisi nama toko, mata uang, provider pembayaran, metadata, dan `setup_completed_at`.
2. Wizard hanya mengumpulkan data non-rahasia. API key, signing secret, dan rekening tetap berasal dari variabel lingkungan/deployment secret; wizard hanya menampilkan status konfigurasinya.
3. Nama toko dibaca storefront dari endpoint publik `/api/v1/setup/store`, sehingga tidak hardcode "Toko Anda".
4. Tombol Deploy to Cloudflare ditambahkan ke README dan dokumentasi dengan catatan jujur bahwa monorepo belum didukung; jalur yang bekerja adalah `bun run deploy` setelah D1/R2 dan rahasia disiapkan.
5. Migrasi tetap dijalankan oleh perintah deploy, bukan oleh wizard.

## Konsekuensi

- Positif: pemilik toko punya jalur jelas setelah deploy, dan tidak ada rahasia yang tersimpan di D1 atau diketik di browser.
- Negatif: wizard tidak bisa mengganti kredensial; pemilik tetap perlu mengakses dashboard Cloudflare untuk secret.
- Perlu dipantau: dukungan Cloudflare terhadap monorepo. Bila tersedia, tombol dapat menggantikan `bun run deploy` dan dokumentasi diperbarui.
