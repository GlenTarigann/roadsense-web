# Changelog — RoadSense AI (`roadsense-web`)

Seluruh perubahan penting pada aplikasi web **RoadSense AI** dicatat di file ini mengikuti standar [Semantic Versioning](https://semver.org/) (`vMAJOR.MINOR.PATCH`).

---

## [1.2.0] — 2026-12-22 (Area-Aware Priority Score & Rekomendasi Lubang Akurat)

### Ditambahkan
- **Bobot Luas Area Kerusakan (`scoring.ts`, `yoloOnnx.ts`, `/api/reports`):** Skor prioritas kini memperhitungkan ukuran *bounding box* relatif terhadap luas gambar — 1 lubang `D40` besar (`>= 12%` frame) mendapat bonus `+25` (*Tinggi*), lubang sangat besar (`>= 25%` frame) mendapat bonus `+45` (*Darurat* `85/100`), dan area retakan luas (`>= 25%` frame) mendapat bonus `+20`.

### Diperbaiki
- **Rekomendasi Kontekstual untuk Lubang (`D40 >= 1`):** Menghilangkan saran *"sealing retak"* ketika lubang jalan terdeteksi; kini otomatis menyarankan **penambalan aspal (*patching*) / penanganan URC Bina Marga** sesuai tingkat urgensi.

---

## [1.1.0] — 2026-12-22 (Kamera Langsung HP & Anti Double-Submit)

### Ditambahkan
- **Buka Kamera Belakang Langsung di HP (`RoadScanner.tsx` & `LandingDemoScanner.tsx`):** Memisahkan tombol menjadi **Ambil Foto (Kamera)** (`capture="environment"` untuk langsung membuka kamera belakang HP Android/iOS) dan **Pilih dari Galeri**.
- **Auto-GPS Saat Memotret dari Kamera:** Jika foto langsung dari kamera HP tidak membawa metadata EXIF GPS, aplikasi otomatis mengambil koordinat GPS perangkat (`navigator.geolocation`) dan mengisi nama ruas jalan lewat `/api/geocode`.

### Diperbaiki
- **Cegah Pengiriman Laporan Ganda (`RoadScanner.tsx`):** Menambahkan kunci `submittingRef` (anti double-tap cepat) dan status `submitted` sehingga setelah laporan berhasil dikirim, tombol **Kirim Laporan** otomatis terkunci hingga pengguna memilih/memotret foto baru.

---

## [1.0.0] — 2026-12-22 (Rilis Produksi Pertama)

### Ditambahkan
- **Model Edge AI Nyata (`public/models/best.onnx`):** YOLOv8n (`12,18 MB`, `opset=12`, output `[1, 8, 8400]`) hasil training 40 epoch pada 7.000 gambar RDD2022 India & Jepang (`mAP@50 = 0.470`, `Precision = 54,9%`, `Recall = 46,8%`, AP@50 per kelas: `D20 64,8%`, `D40 45,7%`, `D00 42,1%`, `D10 35,4%`).
- **Arsitektur 4 Halaman & Pemisahan Role (RBAC Server-Side):**
  - `/` — Landing Page mobile-first + widget Demo 1x (`localStorage`) + tombol adaptif `Masuk` / `Buka Dasbor`.
  - `/login` — Autentikasi email/kata sandi (hash `scryptSync` + cookie sesi `HttpOnly` HMAC-SHA256), pendaftaran Masyarakat, dan 2 tombol Masuk Cepat Akun Demo (`warga@roadsense.id` & `pu@roadsense.id`).
  - `/warga` — Portal Masyarakat (bottom navigation HP, Lapor Jalan tanpa batas, Laporan Saya beserta status & catatan Dinas PU, serta Peta Sekitar *read-only*).
  - `/pu` — Portal Petugas Dinas PU (sidebar hitam aksen `#0D87B3`, Peta & Panel Verifikasi *Human-in-the-Loop*, Antrean Prioritas + Ekspor CSV 13 kolom, dan Analitik & Transparansi Model AI).
- **Auto-Fill Nama Ruas Jalan (`GET /api/geocode`):** Reverse Geocoding otomatis berbasis OpenStreetMap Nominatim saat lokasi berubah (EXIF GPS, GPS perangkat, atau Pin-Drop peta) + input **Alamat / Patokan Tambahan (Opsional)**.
- **3 Foto Sampel Aspal Nyata (`public/samples/`):** Teruji langsung ke `best.onnx` pada `conf >= 0.40` (`sampel_lubang_darurat.jpg` skor `100` Darurat, `sampel_retak_buaya.jpg` skor `60` Tinggi, `sampel_jalan_mulus.jpg` skor `0` Aman).
- **Database Cloud Produksi Bersih:** Tabel `road_reports` (0 laporan dummy) dan `users` (2 akun demo aktif) dengan validasi koordinat GPS anti-NaN, whitelist thumbnail, dan proteksi RBAC (`POST` wajib login `401`, `PATCH` khusus `pu_officer` / `403` untuk warga).

### Diubah & Diperkuat
- **Design System 5-Warna Ketat:** `#FAF6EC`, `#156FB6`, `#0D87B3`, `#000000`, `#C9D3D8`, tipografi `Plus Jakarta Sans` (`400, 600, 800`), sudut tombol `8px`, nol gradasi, logo HD & favicon `/logo.webp` (`107,7 KB`).
- **Stabilitas ONNX Runtime Web (`1.31.1`):** Mutex serialisasi `runSerialized`, pembersihan tensor WASM (`dispose()`), cache kandidat untuk geser slider Confidence instan (< 5 ms), serta perlindungan anti-XSS popup Leaflet (`escapeHtml`) dan `ResizeObserver` `invalidateSize()`.
