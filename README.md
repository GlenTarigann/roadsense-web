# RoadSense AI (`roadsense-web`)

**Sistem Deteksi Kerusakan Jalan Otomatis & Pemetaan Prioritas Perbaikan Kota Berbasis Computer Vision (YOLOv8n) & Edge AI di Web.**

Dikembangkan untuk **Final Project Bootcamp Intel AI for Future Workforce 2026** (Telkom University & Universitas Kristen Maranatha) dengan arsitektur **100% berbiaya Rp 0** (*zero-cost prototype*).

---

## Ringkasan Fitur & Pemisahan Peran (4 Halaman + RBAC)

| Halaman | Akses / Role | Fungsi Utama |
| :--- | :--- | :--- |
| **`/` (Beranda)** | Publik | Penjelasan ringkas, 3 langkah cara kerja, **Demo AI 1 kali** (`localStorage`, tanpa simpan DB), serta tombol adaptif `Masuk` / `Buka Dasbor`. |
| **`/login`** | Publik | Login & daftar akun Masyarakat (hash `scryptSync` + cookie `HttpOnly` HMAC-SHA256) serta **2 tombol Masuk Cepat Akun Demo**. |
| **`/warga`** | `citizen` (Masyarakat) | *Mobile-first* (bottom nav di HP): **Lapor Jalan** (deteksi YOLOv8n tanpa batas, 3-lapis GPS + auto-fill ruas jalan), **Laporan Saya** (pantau status & catatan Dinas PU), dan **Peta Sekitar** (*read-only*). |
| **`/pu`** | `pu_officer` (Dinas PU) | Sidebar gelap aksen `#0D87B3`: **Peta & Verifikasi** (*Human-in-the-Loop*: `Dilaporkan -> Diverifikasi -> Selesai Diperbaiki` + catatan petugas), **Antrean Prioritas & Ekspor CSV (13 kolom)**, dan **Analitik & Transparansi Model AI**. |

### Akun Demo (Aktif Otomatis di Database)
- **Masyarakat:** `warga@roadsense.id` / `warga123`
- **Petugas Dinas PU:** `pu@roadsense.id` / `pu123`

---

## Arsitektur & Model AI

- **Frontend & API:** Next.js 15 (App Router, TypeScript) + Tailwind CSS v4 + Leaflet (OpenStreetMap).
- **Edge AI di Browser:** Ultralytics **YOLOv8n** diekspor ke **`public/models/best.onnx`** (`12,18 MB`, `opset=12`, output `[1, 8, 8400]`) dan dijalankan langsung di browser melalui `onnxruntime-web@1.31.1` (WASM) — foto penuh tidak dikirim ke server GPU luar.
- **4 Kelas Kerusakan Baku (RDD2022) & Rumus Skor Prioritas (`0–100`):**
  - `0: D00` — Retak Memanjang (bobot `15`)
  - `1: D10` — Retak Melintang (bobot `15`)
  - `2: D20` — Retak Buaya (bobot `30`)
  - `3: D40` — Lubang Jalan (bobot `40`)
  - Rumus (`conf >= 0.40`, NMS `IoU = 0.45`): `min(100, 40*D40 + 30*D20 + 15*D10 + 15*D00)`
  - Kategori: `0` Aman, `1–25` Rendah, `26–55` Sedang, `56–80` Tinggi, `81–100` Darurat.
- **Hasil Uji Aktual Test Set RDD2022 (`7.000` gambar India & Jepang, `40 epochs`, `640×640`):**
  - `mAP@50`: **`0.470`** | `Precision`: **`54,9%`** | `Recall`: **`46,8%`**
  - `AP@50` per kelas: `D20` **`64,8%`** | `D40` **`45,7%`** | `D00` **`42,1%`** | `D10` **`35,4%`**
- **Lokasi & Peta:** EXIF GPS (`exifr`) + Geolocation perangkat + Pin-Drop Leaflet + Reverse Geocoding otomatis (`GET /api/geocode` via OpenStreetMap Nominatim).
- **Database Cloud & Keamanan:** MySQL-compatible cloud serverless (`mysql2` TLSv1.2, skema di `database/schema_tidb.sql`) dengan proteksi RBAC server (`POST /api/reports` wajib login `401`, `PATCH /api/reports` khusus `pu_officer` / `403` untuk warga).

---

## Design System Wajib (Untuk Seluruh Kontributor)

- **5 Token Warna (Tanpa Gradasi):**
  - `--cream: #FAF6EC` (latar utama, teks di atas hitam)
  - `--bright-marine: #156FB6` (tombol aksi utama)
  - `--ocean-blue: #0D87B3` (garis tepi & aksen)
  - `--black: #000000` (teks utama, tombol Masuk, section fitur, navigasi PU)
  - `--muted-on-black: #C9D3D8` (teks penjelas di atas hitam)
- **Tipografi & Aset:** `Plus Jakarta Sans` (`400, 600, 800`), logo `/logo.webp` (`1024×1024`), sudut semua tombol **`8px`**, **0 `bg-gradient-*` / `linear-gradient`**.
- **Aturan Konten:** Mobile-first (utamakan HP), 100% Bahasa Indonesia, dilarang mengarang angka statistik atau testimoni fiktif.

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js `>= 20` & npm `>= 10`
- Git

### Langkah Cepat
```bash
git clone https://github.com/GlenTarigann/roadsense-web.git
cd roadsense-web
npm install
npm run dev
```
Buka `http://localhost:3000`.

> **Catatan Database Lokal:** Tanpa file `.env.local`, aplikasi tetap bisa dijalankan untuk pengembangan UI/UX (berjalan pada mode lokal/fallback). Untuk menyambungkan ke database cloud, salin `.env.example` menjadi `.env.local` lalu isi 5 kredensial DB + `AUTH_SECRET` (minta nilai konfigurasi secara privat dari Project Lead — **JANGAN PERNAH commit `.env.local` ke Git**).

### Variabel Lingkungan Produksi (Vercel — 6 Variabel Wajib)
- `TIDB_HOST`
- `TIDB_PORT` (`4000`)
- `TIDB_USER`
- `TIDB_PASSWORD`
- `TIDB_DATABASE` (`roadsense_ai`)
- `AUTH_SECRET` (string acak 64 karakter hex untuk tanda tangan cookie sesi)

---

## Struktur Folder Utama

```text
roadsense-web/
├── .github/
│   ├── pull_request_template.md    # Checklist otomatis saat buka Pull Request
│   └── workflows/ci.yml            # CI otomatis: tsc --noEmit & npm run build
├── database/schema_tidb.sql        # Skema SQL tabel road_reports & users
├── public/
│   ├── logo.webp                   # Logo HD simetris + favicon
│   ├── models/best.onnx            # Model YOLOv8n ONNX (12,18 MB)
│   └── samples/                    # 3 foto jalan aspal nyata (Darurat, Tinggi, Aman)
├── src/
│   ├── app/                        # Halaman /, /login, /warga, /pu & API /api/*
│   ├── components/                 # Komponen UI (Landing, Warga, PU, Scanner, Peta, Analitik)
│   └── lib/                        # yoloOnnx, scoring, auth, db, modelMetrics, exportCsv
├── CONTRIBUTING.md                 # Panduan kolaborasi tim (Branch -> PR -> Review)
├── VERSIONING_AND_RELEASE_GUIDE.md # Aturan SemVer, Git Tag & rilis Vercel
└── CHANGELOG.md                    # Riwayat perubahan tiap versi
```

---

## Tim Pengembang (`ROADSENSE AI`)
1. **Glen Vian Agus Cahya Tarigan** (`102022400308`) — S1 Sistem Informasi, Telkom University
2. **Youlanda Nelva Haezer** (`2472058`) — Teknik Informatika, Universitas Kristen Maranatha
3. **Gracia Gebriella Sianturi** (`102022400331`) — S1 Sistem Informasi, Telkom University
4. **Yency Wiradjaja** (`102022400139`) — S1 Sistem Informasi, Telkom University

---

## Peta Dokumen Tambahan
- Cara kontribusi & alur Pull Request tim: baca **`CONTRIBUTING.md`**
- Cara naik versi (`v1.0.0 -> v1.1.0`) & tag rilis: baca **`VERSIONING_AND_RELEASE_GUIDE.md`**
- Riwayat perubahan per versi: baca **`CHANGELOG.md`**
