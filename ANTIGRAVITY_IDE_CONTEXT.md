# ANTIGRAVITY IDE — KONTEKS & ALUR PENGEMBANGAN `roadsense-web`

> **Tujuan File Ini:** Menjadi **konteks tunggal** untuk AI Agent di **Antigravity IDE** agar bisa langsung melanjutkan pengembangan, integrasi MySQL TiDB + YOLOv8n ONNX, perbaikan UI/UX, pengujian, dan deploy Vercel untuk proyek **RoadSense AI** tanpa kehilangan arah, lalu menghasilkan **Laporan Akhir Berbentuk Teks** yang siap di-copy-paste kembali ke ruang koordinasi utama (untuk pembuatan Slide `.pptx` & Video Presentasi).
>
> **Referensi Lengkap Proyek (di folder induk):** `../CONTEXT_ROADSENSE_AI.md`  
> **Panduan Versioning, GitHub Branching & Rilis:** `./VERSIONING_AND_RELEASE_GUIDE.md` & `./CHANGELOG.md` (Repo: `https://github.com/GlenTarigann/roadsense-web.git`)  
> **Deadline Pengumpulan Final Project:** **Rabu, 23 Desember 2026 pukul 23:59 WIB**

---

## 1. Instruksi untuk AI Agent di Antigravity IDE

Saat membantu user (**Glen Vian Agus Cahya Tarigan**, Project Lead & Web/Edge AI Developer) di folder `roadsense-web/`, ikuti aturan berikut:

1. **Bahasa & Gaya Komunikasi:** Gunakan **Bahasa Indonesia** yang jelas, ringkas, dan edukatif (user sambil belajar memahami arsitektur & kodenya).
2. **Biaya Wajib Rp 0:** Dilarang menyarankan atau menambahkan layanan berbayar, API berbayar, atau backend Python berbayar. Seluruh stack harus tetap 100% gratis: **Next.js (App Router) + TypeScript + Tailwind CSS + ONNX Runtime Web (Client-Side Edge AI) + Leaflet (OpenStreetMap) + MySQL TiDB Cloud Serverless + Vercel Hobby**.
3. **Jaga Kontrak Teknis:** Jangan mengubah urutan 4 kelas kerusakan (`0:D00, 1:D10, 2:D20, 3:D40`), rumus *Priority Score*, maupun kolom ekspor CSV kecuali diminta secara eksplisit oleh user.
4. **Keamanan & Privasi:**
   - **JANGAN PERNAH** meng-commit `.env.local` atau password TiDB ke Git/GitHub (`.env*.local` sudah di-ignore di `.gitignore`).
   - Jangan menyimpan foto full-res (hanya thumbnail terkompresi/ringkas) dan selalu tampilkan peringatan privasi & *Human-in-the-Loop* (AI hanya alat bantu skrining awal; keputusan perbaikan tetap di petugas Dinas PU).
5. **Kejujuran Data & Metrik:** Jangan pernah mengarang angka metrik model (`mAP@50`, `Precision`, `Recall`), URL Vercel, atau hasil uji lokal. Jika suatu bagian belum selesai (mis. `best.onnx` belum masuk atau TiDB belum dihubungkan), tulis jujur statusnya apa adanya.
6. **Siap Cetak Laporan Teks:** Ketika user meminta **"buatkan laporan akhir"** di akhir sesi IDE, ikuti persis format di **Bagian 6** file ini dengan membaca kondisi file aktual di workspace (seperti `src/lib/modelMetrics.ts`, `public/models/`, `package.json`, git log, dan info URL/hasil tes dari user).

---

## 2. Status Codebase Saat Ini (Baseline Terverifikasi)

Proyek `roadsense-web` sudah di-scaffold penuh, dependensi sudah terpasang (`node_modules` ada), dan **`npm run build` sudah lulus dengan 0 error** (`Next.js 15`, route statis `/` dan route serverless dinamis `/api/reports`).

### Struktur File Penting `roadsense-web/`
```text
roadsense-web/
├── ANTIGRAVITY_IDE_CONTEXT.md      # File ini (Konteks IDE + Alur + Template Laporan)
├── README.md                       # Panduan singkat lokal, TiDB, dan Vercel
├── .env.example                    # Template 5 env var MySQL TiDB (salin ke .env.local)
├── next.config.ts                  # serverExternalPackages: ["mysql2"], images: unoptimized
├── database/
│   └── schema_tidb.sql             # DDL tabel `road_reports` untuk MySQL TiDB Cloud
├── public/
│   ├── models/
│   │   └── README.txt              # [TODO] Letakkan `best.onnx` dari Youlanda di folder ini
│   └── samples/
│       ├── sampel_lubang_darurat.png   # Gambar sampel ilustrasi (bisa diganti foto asli Gracia)
│       ├── sampel_retak_buaya.png      # Gambar sampel ilustrasi (bisa diganti foto asli Gracia)
│       └── sampel_jalan_mulus.png      # Gambar sampel ilustrasi (bisa diganti foto asli Gracia)
└── src/
    ├── app/
    │   ├── layout.tsx              # Metadata & root layout
    │   ├── globals.css             # Tailwind v4 + styling Leaflet
    │   ├── page.tsx                # Header status live (AI & DB pill) + 3 Tab utama
    │   └── api/
    │       └── reports/route.ts    # API Serverless: GET, POST, PATCH ke MySQL TiDB (+ fallback lokal)
    ├── components/
    │   ├── RoadScanner.tsx         # Tab 1: Upload / Sampel 1-klik, Canvas bbox, slider conf, 3-lapis GPS, submit DB
    │   ├── PriorityMap.tsx         # Tab 2: Peta Leaflet OSM, filter urgensi, verifikasi Dinas PU, tabel ranking, ekspor CSV
    │   ├── MiniPinMap.tsx          # Peta mini pin-drop lokasi (client-only Leaflet)
    │   └── AnalyticsPanel.tsx      # Tab 3: KPI laporan, breakdown 4 kelas, statistik BPS 2024, metrik model, Responsible AI, profil tim
    └── lib/
        ├── types.ts                # Interface TypeScript (RoadReport, DetectionBox, PuStatus, dll.)
        ├── scoring.ts              # CLASS_META, rumus computePriorityScore(), badge warna urgensi & status PU
        ├── modelMetrics.ts         # [TODO UPDATE] Angka mAP@50, Precision, Recall (RDD2022 & Validasi Lokal 15-20 foto)
        ├── seedData.ts             # 6 laporan awal area Bandung/Tel-U/Maranatha (bisa diganti/diperkaya foto Gracia)
        ├── db.ts                   # Pool mysql2/promise SSL TLSv1.2 untuk TiDB + auto-create table
        ├── yoloOnnx.ts             # Engine ONNX Runtime Web (WASM CDN 1.20.1, 640x640 letterbox, NMS IoU 0.45, fallback simulasi)
        └── exportCsv.ts            # Generator file CSV UTF-8 BOM (13 kolom) siap buka di Excel Dinas PU
```

### Hal yang Sudah Berjalan vs. Sisa Target (Update Handoff 22 Des 2026)
- **SELESAI — Fase 1 (Uji Lokal, Keamanan & UI/UX):**
  - `npm run dev` terverifikasi jalan; `tsc --noEmit` & self-check `scoring.ts` lulus **0 error**.
  - 4 paket skill proyek sudah terpasang di `.agents/skills/` (`taste-skill`, `web-design-guidelines`, `codebase-design`, `ponytail`; folder `.agents/` sudah di-ignore di `.gitignore` karena berukuran ~112 MB).
  - Hardening kode & UI sudah diterapkan: sanitasi XSS popup Leaflet (`escapeHtml`), validasi koordinat & `thumbnail_url` di `/api/reports`, fitur edit & simpan **Catatan Petugas Dinas PU** (`PATCH`), rekonsiliasi jumlah titik di filter urgensi, *skip link*, `focus-visible`, `aria-live`, dan `tabular-nums`.
- **SELESAI — Fase 2 (MySQL TiDB Cloud Serverless Live):**
  - `.env.local` sudah terkonfigurasi dengan 5 variabel `TIDB_*` (`TIDB_HOST`, `TIDB_PORT=4000`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE=roadsense_ai` di region `ap-southeast-1`). *Catatan: Saat deploy Vercel nanti, wajib gunakan nama `TIDB_*`, bukan `DB_*`.*
  - Database `roadsense_ai` & tabel `road_reports` sudah aktif (`8.0.11-TiDB-v8.5.3-serverless`), lulus tes `GET`, `POST`, dan `PATCH` dari browser (**7 laporan tersimpan**, termasuk laporan uji baru `"Depan Indomaret"` yang berhasil diubah statusnya menjadi `Diverifikasi`).
- **BELUM / SISA TARGET (Lanjutkan oleh Model AI Berikutnya):**
  1. **Fase 3:** Memasukkan model nyata **`public/models/best.onnx`** dari Youlanda + uji 3 skenario & catat `ms` + update metrik nyata RDD2022 di `src/lib/modelMetrics.ts`.
  2. **Fase 4:** Memperbarui foto sampel lokal & hasil validasi 15–20 foto lapangan (Gracia & Yency) di `src/lib/modelMetrics.ts` (catat 2 contoh sukses & 1 contoh error jujur).
  3. **Fase 5:** `npm run build` (0 error), `git init` & push ke GitHub (pastikan `.env.local` dan `.agents/` tidak ikut ter-commit), deploy ke **Vercel** + isi 5 Env Vars `TIDB_*`, dan QA Incognito (Laptop & HP).

---

## 3. Kontrak Teknis yang Wajib Dijaga

### A. 4 Kelas Deteksi YOLOv8n (`src/lib/scoring.ts` & `src/lib/yoloOnnx.ts`)
Urutan `class_id` pada model `best.onnx` **HARUS PERSIS** seperti ini:

| `class_id` | Kode | Nama Bahasa Indonesia | Bobot Skor | Warna Box |
| :---: | :---: | :--- | :---: | :---: |
| `0` | `D00` | Retak Memanjang | `15` | Kuning (`#eab308`) |
| `1` | `D10` | Retak Melintang | `15` | Oranye muda (`#f59e0b`) |
| `2` | `D20` | Retak Buaya | `30` | Oranye tua (`#f97316`) |
| `3` | `D40` | Lubang Jalan | `40` | Merah (`#ef4444`) |

- **Format Export Colab (Youlanda):** `best.export(format="onnx", imgsz=640, opset=12, simplify=True)`
- **Default Threshold:** `Confidence >= 0.40`, `NMS IoU = 0.45`.
- **Shape Output ONNX yang Didukung `yoloOnnx.ts`:** `[1, 8, 8400]` dan `[1, 8400, 8]` (4 bbox `[cx, cy, w, h]` + 4 class scores). Jika model Youlanda memiliki variasi shape/urutan kelas, sesuaikan di `src/lib/yoloOnnx.ts` dan catat di laporan akhir!

### B. Rumus *Priority Score* & Kategori Urgensi (`src/lib/scoring.ts`)
```text
Priority Score = min(100, 40 * count(D40) + 30 * count(D20) + 15 * count(D10) + 15 * count(D00))
```
- `0` -> **Aman**
- `1 - 25` -> **Rendah**
- `26 - 55` -> **Sedang**
- `56 - 80` -> **Tinggi**
- `81 - 100` -> **Darurat**

### C. Database MySQL TiDB Cloud Serverless (`database/schema_tidb.sql`)
- Tabel: `road_reports` (kolom: `id`, `created_at`, `road_name`, `latitude`, `longitude`, `location_source`, `priority_score`, `urgency`, `d00_count`, `d10_count`, `d20_count`, `d40_count`, `max_confidence`, `avg_confidence`, `inference_ms`, `model_mode`, `detections_json`, `thumbnail_data_url`, `pu_status`, `pu_notes`, `updated_at`).
- Environment Variables wajib (`.env.local` & Vercel):
  `TIDB_HOST`, `TIDB_PORT` (`4000`), `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE` (`roadsense_ai`).
- Status *Human-in-the-Loop* Dinas PU: `Dilaporkan` -> `Diverifikasi` -> `Selesai Diperbaiki`.

### D. Format Ekspor CSV Dinas PU (`src/lib/exportCsv.ts`)
13 kolom UTF-8 BOM: `id, tanggal_waktu, nama_jalan, latitude, longitude, skor_prioritas, kategori_urgensi, jumlah_lubang_D40, jumlah_retak_buaya_D20, jumlah_retak_melintang_D10, jumlah_retak_memanjang_D00, status_pu, link_google_maps`.

---

## 4. Alur Kerja Step-by-Step di Antigravity IDE

Kerjakan secara berurutan per fase. Centang/catat hasil setiap fase agar mudah direkap di laporan akhir.

### Fase 1: Uji Jalan Lokal & Review UI/UX Awal
1. Buka terminal di folder `roadsense-web/`, jalankan:
   ```bash
   npm run dev
   ```
2. Buka `http://localhost:3000` di browser dan uji seluruh alur:
   - **Tab 1 (Deteksi Jalan):** Klik 3 tombol sampel 1-klik -> cek bounding box muncul, slider confidence bekerja, lokasi (EXIF / Browser GPS / Pin-Drop) bisa dipilih, dan tombol simpan laporan bekerja.
   - **Tab 2 (Peta Prioritas & Dinas PU):** Cek peta OpenStreetMap Leaflet tampil rapi (tidak kepotong/blank), filter urgensi berfungsi, panel Verifikasi Dinas PU bisa ubah status, dan tombol **Unduh CSV** menghasilkan file `.csv` yang rapi di Excel.
   - **Tab 3 (Analitik & Transparansi AI):** Cek semua kartu KPI, grafik 4 kelas, statistik BPS 2024, metrik evaluasi, dan data 4 anggota tim.
3. Perbaiki bila ada bug UI, responsivitas mobile, atau kenyamanan UX yang ingin ditingkatkan.

### Fase 2: Integrasi Database MySQL TiDB Cloud Serverless
1. Buat cluster gratis **TiDB Cloud Serverless** di `https://tidbcloud.com` (region terdekat: `Singapore / ap-southeast-1`).
2. Di **SQL Editor** TiDB Cloud, jalankan isi file `database/schema_tidb.sql`.
3. Buat file `.env.local` di root `roadsense-web/` (salin dari `.env.example`) lalu isi `TIDB_HOST`, `TIDB_PORT=4000`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE=roadsense_ai`.
4. Restart `npm run dev` dan verifikasi:
   - Pill di header berubah menjadi hijau: **`DB: MySQL TiDB Live`**.
   - Tes **POST:** Scan 1 gambar -> klik **Simpan Laporan** -> refresh halaman (`F5`) -> data tetap tersimpan dari TiDB!
   - Tes **PATCH:** Di Tab 2, ubah status laporan menjadi `Diverifikasi` + isi catatan petugas -> klik Simpan -> refresh (`F5`) -> status tetap `Diverifikasi`.
   - Tes **CSV:** Unduh CSV dan pastikan laporan baru dari TiDB ikut terekspor lengkap dengan link Google Maps.

### Fase 3: Integrasi Model AI `best.onnx` (dari Youlanda)
1. Letakkan file `best.onnx` hasil training YOLOv8n ke:
   ```text
   roadsense-web/public/models/best.onnx
   ```
   *(Pastikan ukuran file idealnya <= 15 MB agar cepat dimuat di Vercel & browser).*
2. Refresh aplikasi dan verifikasi:
   - Pill di header berubah menjadi hijau: **`AI: YOLOv8n ONNX Aktif`**.
   - Cek Console browser (`F12`): tidak ada error CORS, WASM, atau tensor shape.
   - Jika output tensor `best.onnx` berbeda atau bounding box meleset/tidak muncul, minta AI IDE memeriksa dimensi output tensor di `src/lib/yoloOnnx.ts` dan memperbaikinya.
3. Uji dengan 3 skenario: foto jalan berlubang (`D40`), foto jalan retak (`D00/D10/D20`), dan foto jalan mulus (`Aman`, skor `0`). Catat **rata-rata waktu inferensi (`ms`)**.
4. Update angka hasil training RDD2022 (`mAP50`, `precision`, `recall`, `epochs`, `statusLabel`) di `src/lib/modelMetrics.ts`.

### Fase 4: Integrasi Foto Lapangan & Validasi Lokal (dari Gracia & Yency)
1. (Opsional tapi sangat disarankan untuk demo) Ganti atau tambahkan foto sampel asli jalan sekitar Tel-U / Bandung di `public/samples/` dan perbarui referensi tombol sampel di `src/components/RoadScanner.tsx` serta `src/lib/seedData.ts`.
2. Uji 15–20 foto lapangan asli melalui Tab 1 (atau bandingkan dengan hasil validasi Gracia & Yency):
   - Hitung/catat hasil `TP`, `FP`, `FN`, **Precision Lokal**, dan **Recall Lokal**.
   - Update bagian `localValidation` di `src/lib/modelMetrics.ts`.
   - Catat **2 contoh deteksi berhasil terbaik** dan **1 contoh kegagalan/error jujur** (misal: bayangan pohon atau genangan air terbaca palsu / lubang kecil terlewat) — ini sangat bernilai tinggi untuk slide **Evaluasi & Responsible AI**!

### Fase 5: Verifikasi Build & Deploy ke Vercel
1. Jalankan pengecekan build produksi:
   ```bash
   npm run build
   ```
   Pastikan **0 error** TypeScript / Next.js.
2. Pastikan `.env.local` **TIDAK** ikut ter-commit (`git status`).
3. Push repository `roadsense-web` ke GitHub.
4. Import repo ke **Vercel** (`https://vercel.com`):
   - Framework Preset: `Next.js` (Root Directory: `roadsense-web` jika satu repo bersama dokumen, atau `.` jika repo khusus `roadsense-web`).
   - Masukkan **5 Environment Variables TiDB** (`TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE`) di *Project Settings -> Environment Variables*.
   - Klik **Deploy**.
5. **QA Wajib di Browser Incognito (Laptop & HP):**
   - Buka URL live `https://....vercel.app` di jendela Incognito.
   - Pastikan badge `AI: YOLOv8n ONNX Aktif` (atau catat jika masih simulasi) dan `DB: MySQL TiDB Live` menyala.
   - Tes 1 kali full flow: Deteksi gambar -> Pin lokasi -> Simpan ke TiDB -> Cek di Peta -> Ubah Status Dinas PU -> Unduh CSV -> Refresh halaman.

---

## 5. Prompt Handoff Saat Ganti Model AI di Antigravity IDE

Jika berganti model AI atau membuka sesi chat baru, copy-paste prompt singkat ini:

```text
Baca file ANTIGRAVITY_IDE_CONTEXT.md dan aktifkan skill proyek di .agents/skills/ (terutama ponytail, codebase-design, dan web-design-guidelines). Fase 1 (uji lokal + hardening UI/XSS) dan Fase 2 (MySQL TiDB Cloud Serverless di .env.local) SUDAH SELESAI. Konfirmasi singkat kamu paham kontrak teknisnya tanpa mengubah file dulu, lalu bantu saya lanjut mulai dari Fase 3 (integrasi best.onnx), Fase 4 (validasi foto lokal), hingga Fase 5 (build & deploy Vercel).
```

---

## 6. Format Laporan Akhir Berbentuk Teks (Untuk Copy-Paste Balik ke Chat Utama)

Setelah pengerjaan kode & deploy selesai, user cukup mengetik prompt ini di Antigravity IDE:

```text
Buatkan Laporan Akhir proyek roadsense-web berdasarkan kondisi aktual codebase, hasil tes, dan deploy kita hari ini. Wajib ikuti persis struktur template pada Bagian 6 file ANTIGRAVITY_IDE_CONTEXT.md dalam satu blok teks/Markdown yang rapi agar bisa langsung saya copy-paste ke chat utama untuk pembuatan Slide PPTX dan Naskah Video Presentasi. Jangan mengarang data — jika ada item yang belum sempat dikerjakan, tulis jujur statusnya.
```

### Template Wajib Laporan Akhir (Harus Diisi Lengkap oleh AI Agent IDE)

```markdown
=== LAPORAN AKHIR IMPLEMENTASI WEB — ROADSENSE AI ===
Tanggal & Jam Laporan : [YYYY-MM-DD HH:MM WIB]
Status Keseluruhan    : [SELESAI DEPLOY / SELESAI LOKAL / PARSIAL]

1. LINK DEPLOYMENT & REPOSITORY
- Live URL Vercel     : [https://...vercel.app atau BELUM DEPLOY]
- GitHub Repository   : [https://github.com/... atau BELUM PUSH]
- Status `npm run build`: [LULUS 0 ERROR / GAGAL - jelaskan]

2. STATUS AI MODEL (YOLOv8n ONNX — EDGE AI DI BROWSER)
- Mode AI Aktif       : [YOLOv8n ONNX Aktif / Masih Mode Simulasi UI]
- File Model          : [public/models/best.onnx (ukuran ... MB) / Belum dimasukkan]
- Rata-rata Inferensi : [~... ms per gambar di browser laptop / ~... ms di HP]
- Dataset & Training  : [RDD2022 subset ..., ... epochs, input 640x640, conf >= 0.40, NMS IoU 0.45]
- Metrik Uji RDD2022  : mAP@50 = [...] | Precision = [...] | Recall = [...]
- Catatan Teknis ONNX : [Ada/tidak penyesuaian tensor shape atau class mapping]

3. STATUS DATABASE (MYSQL TIDB CLOUD SERVERLESS)
- Mode DB Aktif       : [MySQL TiDB Live / Masih Mode Lokal (Fallback)]
- Region & Tabel      : [mis. ap-southeast-1 / tabel road_reports]
- Uji CRUD & Ekspor   :
  * GET /api/reports  : [OK / Gagal]
  * POST /api/reports : [OK - data bertahan setelah refresh / Gagal]
  * PATCH /api/reports: [OK - status Dinas PU & catatan tersimpan / Gagal]
  * Ekspor CSV (13 kol): [OK - rapi di Excel / Gagal]
- Jumlah Laporan Tersimpan di DB Saat Ini: [... laporan]

4. HASIL VALIDASI FOTO LOKAL (15-20 FOTO JALAN INDONESIA)
- Status Validasi     : [SELESAI / BELUM SELESAI]
- Total Foto Diuji    : [... foto (area: mis. sekitar Tel-U / Bandung)]
- Metrik Lokal        : Precision = [...] | Recall = [...] (TP=..., FP=..., FN=...)
- Contoh Berhasil 1   : [Nama lokasi/foto, kelas terdeteksi, skor prioritas, urgensi]
- Contoh Berhasil 2   : [Nama lokasi/foto, kelas terdeteksi, skor prioritas, urgensi]
- Contoh Error/Limit  : [1 contoh jujur kegagalan model, mis. bayangan/genangan/lubang kecil -> untuk bahan slide Responsible AI]

5. PERUBAHAN & PENINGKATAN KODE/UI YANG DILAKUKAN DI IDE
- [Sebutkan ringkas fitur baru, perbaikan bug, perubahan sampel foto, atau polesan UI/UX yang dikerjakan di IDE]
- [Daftar file utama yang dimodifikasi]

6. HASIL QA TESTING (INCOGNITO DESKTOP & MOBILE)
- Desktop (Incognito) : [OK / Ada catatan: ...]
- Mobile / HP         : [OK / Ada catatan: ...]
- Fitur Terverifikasi : [Upload foto / 3 Tombol Sampel / Slider Confidence / EXIF+GPS+Pin-Drop / Peta Leaflet / Filter Urgensi / Verifikasi Dinas PU / Ekspor CSV / Tab Analitik]

7. KENDALA, KETERBATASAN & CATATAN UNTUK SLIDE / VIDEO DEMO
- [Hal penting yang perlu diwaspadai saat merekam video demo 5-7 menit]
- [Saran urutan demo terbaik di web live]
=== AKHIR LAPORAN ===
```
