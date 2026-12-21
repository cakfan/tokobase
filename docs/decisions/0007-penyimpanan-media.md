# 0007. Gambar produk disimpan di R2, direferensikan lewat metadata

- Status: diterima
- Tanggal: 2026-12-21

## Konteks

CRUD produk butuh gambar. Kandidatnya: disimpan sebagai base64 di D1, diunggah ke R2, atau menggunakan CDN eksternal. Batasannya: free tier Cloudflare, CPU per request sangat kecil, D1 punya kuota ukuran dan baca/tulis harian, dan skema inti harus tetap kecil ([AGENTS.md](../../AGENTS.md)).

## Keputusan

1. Gambar disimpan sebagai **objek R2** di bucket `tokobase-media` dengan binding `BUCKET`.
2. Kunci objek: `products/<uuid>.<ekstensi>` (ekstensi dari MIME type yang diizinkan). Kunci disimpan sebagai array di `products.metadata.images`, tanpa kolom baru.
3. Worker **hanya menyimpan bytes apa adanya** dan melayani objek lewat `GET /api/media/<key>` dengan `Cache-Control` panjang. Tidak ada resize, kompresi, atau pemrosesan gambar di Worker.
4. Unggahan dibatasi: JPG/PNG/WebP/AVIF, maks. 2 MB, dan kunci pembacaan divalidasi dengan pola tetap.
5. Endpoint unggah berada di bawah `/api/v1/admin/*` sehingga memakai sesi admin yang sudah ada.

## Konsekuensi

- Positif: D1 tetap ringan, gambar bisa di-cache di edge, tidak ada ketergantungan layanan luar, dan skema tidak berubah.
- Negatif: perlu bucket R2 dibuat saat deploy; satu akun Cloudflare per toko berarti satu bucket per toko. Objek yang dihapus dari produk tidak otomatis terhapus dari R2.
- Risiko: metadata bisa berisi kunci yang tidak ada lagi; UI menampilkan gambar rusak bila objek dihapus manual. Perlu pembersihan berkala atau validasi saat baca bila jumlah gambar bertambah.
- Perlu dipantau: biaya R2 di luar free tier bila toko menyimpan banyak gambar, dan kemungkinan memakai `imageService` / transformasi Cloudflare bila diperlukan nanti.
