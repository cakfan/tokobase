# Brand Guideline Tokobase

Panduan identitas visual dan verbal Tokobase. Aset ada di `brand/`, token desain di `brand/tokens.css`, lembar uji visual di [brand/preview.png](brand/preview.png).

![Tokobase](../brand/logo/tokobase-readme-banner.svg)

## 1. Ringkasan

| | |
|---|---|
| **Nama** | Tokobase (satu kata; kapital T di teks biasa, huruf kecil `tokobase` hanya di logo, nama paket, dan CLI) |
| **Esensi** | Fondasi terbuka untuk membangun toko online sendiri |
| **Tagline utama** | Fondasi toko online open source. |
| **Tagline alternatif** | "Buka toko, miliki fondasinya." / "Toko Anda, kode Anda, fondasi Anda." / EN: "The open foundation for your online store." |
| **Sasaran** | Pemilik UMKM, developer freelance, dan agensi kecil di Indonesia |
| **Kepribadian** | Kokoh, hangat, gesit, lugas |

## 2. Konsep

**Tenda di atas fondasi.** Tokobase adalah gabungan *toko* dan *base*. Tanda logonya menggambarkan itu secara harfiah: kios berkanopi yang berdiri di atas sebuah fondasi.

Konsep ini sengaja menolak dua klise: ikon keranjang belanja (milik semua marketplace) dan ikon awan/kode (generik "tech"). Yang diangkat adalah wujud toko yang akrab bagi orang Indonesia (tenda lapak, kanopi ruko) dengan bahasa visual geometris dan modern.

## 3. Filosofi

Empat nilai yang menjadi dasar keputusan produk dan desain:

1. **Fondasi dulu.** Kokoh sebelum ramai fitur: pembayaran yang benar, status pesanan yang jelas, data yang aman. Itu sebabnya "base" ada di nama dan bar fondasi ada di logo.
2. **Terbuka.** Kode terbuka, data milik pemilik toko, tidak ada kunci mati. Toko Anda berjalan di akun Anda sendiri.
3. **Ringan dan hemat.** Dirancang agar bisa jalan di free tier. Sederhana lebih baik daripada rumit.
4. **Lokal dan hangat.** Dibuat untuk cara berjualan di Indonesia, dengan bahasa yang manusiawi, bukan jargon.

## 4. Anatomi logo

```
  ╭───╮ ╭───╮ ╭───╮     <- kanopi: tiga lengkung, dua garis panel
  │   ╰─╯   ╰─╯   │
  ▐▌               ▐▌    <- dua tiang kios
  ▐▌               ▐▌
  ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂     <- base: bar fondasi (kunyit)
```

| Elemen | Makna |
|---|---|
| **Kanopi bergelombang** | Toko, tempat bernaung dan berjualan. Gelombangnya mengingatkan tenda lapak. |
| **Tiga lengkung** | Tiga bagian sistem yang bekerja bersama: API, admin, dan storefront. |
| **Dua garis panel** | Modularitas: bagian-bagian yang bisa diganti atau dikembangkan. |
| **Dua tiang** | Struktur kios yang kokoh. Ruang di antaranya adalah etalase yang terbuka bagi pembeli. |
| **Bar kunyit** | *Base*, fondasi sekaligus lapisan data. Dipisah dengan celah dari tiang untuk menandakan "ruang untuk berkembang" (plugin, tema, kustomisasi). Warna kunyit membawa kehangatan dapur Indonesia. |
| **Wordmark** | Huruf kecil, geometris, ramah. "toko" berwarna tinta, "base" berwarna kobalt: dua bahasa dalam satu nama. |

Wordmark memakai **Plus Jakarta Sans ExtraBold** (SIL OFL), yang dirancang di Jakarta, dan sudah dikonversi menjadi path sehingga tampil sama di mana pun tanpa font terpasang.

## 5. Varian dan berkas

Semua di `brand/logo/` (SVG) dan `brand/exports/` (PNG/ICO).

| Kebutuhan | Berkas |
|---|---|
| Logo utama (latar terang) | `tokobase-logo-horizontal-color.svg` |
| Logo di latar gelap | `tokobase-logo-horizontal-reverse.svg` |
| Logo tersusun (persegi/vertikal) | `tokobase-logo-stacked-color.svg`, `-reverse.svg` |
| Satu warna tinta (cetak hitam-putih, stempel, fotokopi) | `tokobase-logo-horizontal-ink.svg`, `tokobase-mark-ink.svg` |
| Satu warna putih (di atas foto/warna pekat) | `tokobase-logo-horizontal-white.svg`, `tokobase-mark-white.svg` |
| Tanda saja | `tokobase-mark.svg`, `-reverse.svg`, `-ink.svg`, `-white.svg` |
| Wordmark saja | `tokobase-wordmark-color.svg`, `-reverse.svg`, `-ink.svg`, `-white.svg` |
| Ikon aplikasi / avatar | `tokobase-app-icon.svg`, `exports/app-icon-512.png`, `exports/github-avatar-500.png` |
| Favicon | `tokobase-favicon.svg`, `exports/favicon.ico`, `exports/favicon-16/32/48.png` |
| PWA / Android | `exports/app-icon-192.png`, `exports/app-icon-maskable-512.png` |
| iOS | `exports/apple-touch-icon-180.png` |
| Media sosial / pratinjau tautan | `tokobase-og-image.svg`, `exports/og-image-1200x630.png` |
| README / dokumentasi | `tokobase-readme-banner.svg` |

**Aturan memilih varian:** latar terang → *color*. Latar gelap → *reverse*. Latar berwarna pekat, foto, atau satu warna cetak → *white* atau *ink*. Ruang sempit atau persegi → tanda saja atau ikon aplikasi.

## 6. Ruang aman dan ukuran minimum

- **Ruang aman:** sebesar tinggi huruf "o" pada "toko" di semua sisi logo. Untuk tanda saja: seperempat tinggi tanda.
- **Ukuran minimum:**

| Elemen | Digital | Cetak |
|---|---|---|
| Lockup horizontal | 96 px lebar | 25 mm |
| Lockup tersusun | 64 px lebar | 20 mm |
| Tanda saja | 16 px | 6 mm |
| Favicon | 16 px (pakai ikon aplikasi, bukan tanda polos) | n/a |

Di bawah ukuran minimum lockup, gunakan tanda saja. Pada ukuran sangat kecil dua garis panel kanopi akan menghilang, dan itu wajar: tanda tetap terbaca sebagai kios berkanopi.

## 7. Warna

| Nama | Hex | RGB | Peran |
|---|---|---|---|
| **Tinta** | `#0E1330` | 14, 19, 48 | Teks, latar gelap, logo satu warna |
| **Kobalt** | `#4A55FF` | 74, 85, 255 | Warna primer: tombol, tautan, tanda logo |
| **Kobalt 600** | `#3A44E0` | 58, 68, 224 | Hover/aktif |
| **Kobalt muda** | `#9AA1FF` | 154, 161, 255 | "base" di latar gelap, aksen sekunder |
| **Kunyit** | `#FFB000` | 255, 176, 0 | Aksen di latar gelap dan berwarna |
| **Kunyit tua** | `#F29A00` | 242, 154, 0 | Aksen di latar terang (bukan untuk teks) |
| **Kapur** | `#F6F4EE` | 246, 244, 238 | Latar hangat |
| **Putih** | `#FFFFFF` | 255, 255, 255 | Latar utama, teks di atas kobalt |

Skala lengkap (Kobalt 50–900, Abu 100–800) dan warna semantik ada di `brand/tokens.css`.

**Proporsi pemakaian:** ± 60% Kapur/Putih, 25% Tinta, 12% Kobalt, 3% Kunyit. Kunyit adalah bumbu, bukan hidangan utama.

**Kontras (WCAG, dihitung):**

| Teks / elemen | Latar | Rasio | Catatan |
|---|---|---|---|
| Tinta | Putih / Kapur | 18,2 / 16,5 | Teks utama |
| Kobalt | Putih / Kapur | 5,2 / 4,7 | Aman untuk teks dan tautan |
| Putih | Kobalt | 5,2 | Teks tombol |
| Putih | Kobalt 600 | 6,8 | Tombol saat hover |
| Kobalt | Tinta | 3,5 | Hanya untuk elemen grafis/teks besar |
| Kobalt muda | Tinta | 7,7 | Teks di latar gelap |
| Kunyit | Tinta | 9,9 | Aksen di latar gelap |
| Abu 500 | Putih / Kapur | 5,5 / 5,0 | Teks sekunder |
| Kunyit tua | Putih | 2,2 | **Jangan untuk teks**; hanya bar logo dan dekorasi |

Warna semantik: Sukses `#0C7C3C`, Bahaya `#C42B31`, Peringatan `#B45309` (masing-masing ≥ 4,5:1 di atas putih dan kapur).

## 8. Tipografi

- **Plus Jakarta Sans** untuk semua teks antarmuka dan judul (bobot 400–800). Lisensi OFL, gratis, tersedia di Google Fonts / `@fontsource/plus-jakarta-sans`.
- **JetBrains Mono** untuk kode dan angka teknis.
- Cadangan: `ui-sans-serif, system-ui, sans-serif`.

| Gaya | Ukuran / tinggi baris | Bobot | Catatan |
|---|---|---|---|
| Display | 48 / 56 | 800 | Tracking −1% |
| H1 | 36 / 44 | 800 | Tracking −0,5% |
| H2 | 28 / 36 | 700 | |
| H3 | 22 / 30 | 700 | |
| Body | 16 / 26 | 400–500 | Minimal 16 px di layar |
| Kecil | 14 / 22 | 500 | |
| Keterangan | 12 / 18 | 500 | Jangan di bawah 12 px |

Judul memakai *sentence case* ("Tambah produk baru"), bukan Title Case atau HURUF BESAR.

## 9. Elemen grafis pendukung

- **Pita kanopi:** deretan setengah lingkaran yang menggantung dari tepi atas, seperti pada OG image dan banner README. Pakai paling banyak satu per tata letak, hanya di tepi, dan dalam Kobalt di atas Tinta atau Kapur.
- **Bentuk:** sudut membulat konsisten (8 / 12 / 20 px). Hindari sudut tajam kecuali garis panel.
- **Ikon antarmuka:** gaya garis, kisi 24 px, tebal garis 1,75 px, ujung dan sambungan membulat. Disarankan memakai Lucide agar konsisten.
- **Ilustrasi:** geometris datar dari palet merek, tanpa gradien, tanpa bayangan berlebihan.
- **Bayangan:** lembut dan rendah (`0 1px 2px` dan `0 4px 12px` Tinta 8–12%).

## 10. Suara dan gaya bahasa

Bicara seperti rekan yang paham tapi tidak menggurui: **jelas, hangat, lugas.**

| Hindari | Pakai |
|---|---|
| "Order berhasil dibuat dengan sukses." | "Pesanan masuk. Tinggal dikemas." |
| "Terjadi kesalahan pada sistem (Error 500)." | "Ada yang tidak beres di sisi kami. Coba lagi sebentar lagi." |
| "Leverage platform kami untuk optimasi omnichannel." | "Satu toko, semua pesanan di satu tempat." |
| "Konfigurasi webhook gagal diverifikasi." | "Notifikasi pembayaran ditolak karena tanda tangannya tidak cocok. Cek kunci rahasia Anda." |

Prinsip: sapaan "Anda" di antarmuka dan dokumentasi; kalimat pendek; istilah teknis dijelaskan sekali; tidak berlebihan dengan tanda seru atau emoji; jujur tentang batasan.

## 11. Aplikasi di berbagai media

**Web dan aplikasi**
```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/tokobase-favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:image" content="https://domain-anda/og-image-1200x630.png">
<meta name="theme-color" content="#4A55FF">
```
```json
{
  "icons": [
    { "src": "/app-icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/app-icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/app-icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

**Repositori:** banner README dari `tokobase-readme-banner.svg`, avatar organisasi dari `github-avatar-500.png`, social preview dari OG image.

**Cetak dan merchandise:** gunakan versi satu warna (*ink* atau *white*) untuk stiker, stempel, sablon, bordir (minimal 15 mm), dan fotokopi hitam-putih. Di atas Kunyit, gunakan logo *ink*. Di atas Kobalt, gunakan logo *white*.

**Gelap/terang:** pilih varian berdasarkan latar, jangan memakai logo *color* di atas Tinta.

**Foto:** di atas foto, pakai varian *white* atau *ink* pada area yang tenang dan kontras. Jangan menaruh logo berwarna di atas foto ramai.

**Penting untuk produk:** admin Tokobase memakai merek Tokobase. **Storefront adalah merek pemilik toko**, bukan Tokobase. Tema storefront tidak boleh memaksakan logo atau palet Tokobase; sisipan opsional seperti "Dibuat dengan Tokobase" di footer harus kecil, netral, dan bisa dimatikan.

## 12. Yang tidak boleh dilakukan

- Mengubah warna di luar palet, atau menukar warna kanopi dan bar.
- Meregangkan, memiringkan, memutar, memberi garis tepi, bayangan, atau gradien.
- Mengganti huruf wordmark atau menulisnya "TokoBase" / "Toko Base".
- Memindahkan bar fondasi, menempelkannya ke tiang, atau menghapus celahnya.
- Menambah tiang ketiga di tengah atau mengubah tiang menjadi satu batang tunggal (lihat catatan riwayat di bawah).
- Memakai logo *color* di atas latar Kobalt atau foto ramai.
- Menulis "base" dengan Kunyit di atas latar terang.
- Memakai tanda polos sebagai favicon di tab gelap; pakai ikon aplikasi (ubin kobalt).

## 13. Aksesibilitas

- Rasio kontras teks minimal 4,5:1 (3:1 untuk teks besar ≥ 24 px atau 18,5 px tebal).
- Fokus keyboard: garis Kobalt 2 px dengan jarak 2 px; di latar gelap pakai Kobalt muda.
- Area sentuh minimal 44 × 44 px.
- Jangan mengandalkan warna saja untuk status; sertakan ikon atau teks.
- Logo SVG memuat `<title>` dan `aria-label` "Tokobase". Beri `alt` yang sesuai saat dipakai sebagai gambar.

## 14. Pemeliharaan aset

Semua aset dihasilkan dari satu sumber geometri:

```bash
pip install fonttools cairosvg pillow brotli
python3 brand/source/generate_assets.py   # SVG, PNG, ICO
python3 brand/source/make_preview.py      # docs/brand/preview.png
```

Ubah palet atau bentuk **hanya** di `generate_assets.py` dan `brand/tokens.css`, lalu jalankan ulang dan perbarui dokumen ini. Perubahan identitas yang berarti dicatat sebagai ADR.

## 15. Riwayat desain

Versi awal tanda memakai satu tiang di bawah tiga lengkung kanopi (membentuk huruf T). Versi itu **dibatalkan** karena ada yang membacanya sebagai kepalan dengan satu jari menjulur, yaitu isyarat yang tidak pantas. Tanda diganti menjadi kios dengan dua tiang. Pelajaran: setiap perubahan bentuk tanda harus diuji dengan orang lain, juga dibalik dan diputar, sebelum dipakai. Lihat [ADR 0005](decisions/0005-identitas-visual-tokobase.md).

## 16. Status dan batasan

- Logo diuji secara visual (oleh pembuatnya dan satu peninjau) pada ukuran 16–256 px dan pada latar putih, kapur, tinta, kobalt, dan kunyit. Belum diuji di media cetak fisik.
- **Belum ada pemeriksaan kemiripan merek** (PDKI) untuk nama maupun logo, dan ketersediaan domain, organisasi GitHub, serta scope npm belum diverifikasi.
- **Belum ada kebijakan lisensi untuk aset merek.** Lisensi kode dan aturan pemakaian nama/logo oleh fork perlu diputuskan sebelum repo dibuka (lihat roadmap).
- Kunyit mendekati warna oranye merek lain di ekosistem (misalnya Cloudflare, Shopee). Perbedaannya ada pada nuansa kuning-emas dan pemakaian hanya sebagai aksen kecil; tetap perlu dipantau.
