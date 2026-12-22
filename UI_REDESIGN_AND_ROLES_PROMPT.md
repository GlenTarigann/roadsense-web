# SPESIFIKASI PEROMBAKAN UI & PEMISAHAN ROLE — `roadsense-web`

> **Dokumen ini adalah acuan implementasi resmi untuk AI Agent di Antigravity IDE.**  
> **Prasyarat:** Tetap pertahankan seluruh fungsi yang sudah lulus di Fase 1 & 2 (`yoloOnnx.ts`, koneksi MySQL TiDB Live di `db.ts`, `scoring.ts`, `exportCsv.ts`, serta hardening keamanan `escapeHtml`, whitelist `thumbnail_url`, validasi GPS, dan aksesibilitas).

---

## 1. Design System Wajib (Ketat — Jangan Menyimpang)

### Palet Warna (CSS Variables di `src/app/globals.css`)
```css
:root {
  --cream: #FAF6EC;          /* latar utama, teks utama di atas warna gelap */
  --bright-marine: #156FB6;  /* tombol aksi utama */
  --ocean-blue: #0D87B3;     /* garis tepi, pembatas section, dan aksen */
  --black: #000000;          /* teks utama, tombol Masuk, bagian fitur, navigasi PU */
  --muted-on-black: #C9D3D8; /* teks penjelas di atas warna hitam */
}
```
- *(Khusus kotak deteksi AI & badge urgensi `D00/D10/D20/D40` / `Darurat–Aman`, tetap gunakan warna semantik datar agar mudah dibedakan di peta & canvas — tanpa gradasi).*

### Tipografi & Aset Logo
- **Font:** `Plus Jakarta Sans` bobot `400`, `600`, `800` menggunakan `next/font/google` di `src/app/layout.tsx`.
- **Logo Resmi:** Gunakan `/logo.webp` (file HD `1024×1024` transparan, sudah di-crop simetris & dioptimasi ringan di `public/logo.webp` agar tajam di Header maupun besar di Hero serta sangat cepat dimuat di HP).

### Aturan Visual & Konten (Wajib Dipatuhi)
1. **Responsif Mobile-First (Diutamakan HP):** Semua halaman nyaman dipakai di layar `360px–430px` (area sentuh tombol >= 44px, peta tidak mengunci scroll HP, tabel menjadi kartu rapi atau scroll horizontal bersih di HP), lalu melebar proporsional di desktop.
2. **Simpel, Sudut Tombol `8px`, Tanpa Gradasi:** Semua tombol memakai `rounded-[8px]` (`border-radius: 8px`). **DILARANG** memakai `bg-gradient-*` atau `linear-gradient` di seluruh komponen.
3. **100% Bahasa Indonesia:** Semua label, tombol, placeholder, pesan error, dan navigasi berbahasa Indonesia yang jelas dan singkat.
4. **DILARANG Mengarang Angka Statistik atau Testimoni:** Tidak boleh ada angka klaim fiktif (mis. "10.000+ jalan diperbaiki") maupun testimoni buatan. Angka yang tampil di UI hanya boleh berasal dari **data aktual di MySQL TiDB** dan konfigurasi transparan di `src/lib/modelMetrics.ts`.

---

## 2. Arsitektur 4 Halaman & Pemisahan Role (RBAC)

### A. Landing Page Publik (`/`)
Susunan halaman **wajib mengikuti urutan berikut**:
1. **Header (Sticky, latar `#FAF6EC`, garis bawah halus `#0D87B3`/hitam tipis):**
   - **Kiri:** `<img src="/logo.webp" ... />` + teks `"RoadSense AI"` (`font-extrabold`, `#000000`).
   - **Kanan (Desktop):** Menu `Beranda` (`#beranda`), `Fitur` (`#fitur`), `Tentang` (`#tentang`), dan tombol **`Masuk`** (latar `#000000`, teks `#FAF6EC`, `rounded-[8px]`, menuju `/login`).
   - **Jika pengguna sudah login:** Tombol `Masuk` otomatis berubah menjadi **`Buka Dasbor`** (mengarah ke `/warga` atau `/pu` sesuai role aktif).
   - **HP:** Menu lipat (*mobile menu drawer*) yang rapi dan mudah disentuh.
2. **Hero (`#beranda`, latar `#FAF6EC`):**
   - **Kiri:**
     - Judul utama (`font-extrabold`): **`Kenali kondisi jalan sebelum makin rusak`**
     - Deskripsi singkat (1–2 kalimat): menjelaskan warga dapat memotret kondisi jalan untuk deteksi otomatis jenis kerusakan dan membantu Dinas PU menentukan prioritas perbaikan.
     - 2 Tombol (`rounded-[8px]`):
       1. **`Unggah foto jalan`** — tombol utama latar `#156FB6`, teks `#FAF6EC` (scroll halus & fokus ke bagian Demo 1x `#demo`, atau langsung ke `/warga` bila sudah login sebagai warga).
       2. **`Lihat cara kerja`** — tombol sekunder latar transparan, garis tepi `#0D87B3`, teks `#000000` (scroll halus ke `#fitur`).
   - **Kanan:** Logo besar `/logo.webp` (tampil proporsional di desktop, dan rapi/ringkas di atas atau bawah teks pada layar HP).
3. **Bagian Fitur (`#fitur` — Latar `#000000`, garis atas `4px solid #0D87B3`):**
   - Berisi **3 fitur utama** dengan teks judul `#FAF6EC` dan penjelas `#C9D3D8` (desain simpel, tanpa gradasi):
     1. **Unggah foto jalan** — Ambil foto dari HP atau pilih foto jalan dari galeri.
     2. **AI mengenali kerusakan** — Model YOLOv8n berjalan langsung di browser untuk menandai retakan dan lubang jalan beserta skor prioritasnya.
     3. **Pantau lokasinya** — Titik kerusakan tercatat bersama koordinat GPS agar dapat diverifikasi dan dipantau perbaikannya oleh Dinas PU.
4. **Bagian Demo 1 Kali (`#demo` — Latar `#FAF6EC`, garis batas `#0D87B3`):**
   - Pengunjung yang belum login dapat mencoba **tepat 1 kali deteksi** (unggah foto sendiri atau pilih 1 dari 3 tombol sampel) memakai `yoloOnnx.ts` untuk melihat kotak deteksi dan skor prioritas.
   - Mode demo **tidak menyimpan laporan ke database**.
   - Setelah 1 kali deteksi selesai, simpan status di `localStorage` (`roadsense_guest_demo_used = "1"`). Saat kuota 1 kali habis, tombol unggah/sampel terkunci dengan kartu informasi jelas: **"Batas demo 1 kali sudah digunakan. Masuk untuk melapor tanpa batas, menyimpan titik ke peta, dan memantau status perbaikan."** beserta tombol **`Masuk / Daftar`** (`#156FB6`, `rounded-[8px]`) ke `/login`.
5. **Bagian Tentang (`#tentang` — Latar `#FAF6EC` dengan garis pemisah `#0D87B3`) + Footer Ringkas:**
   - Perbandingan singkat 2 peran (**Masyarakat Umum** vs **Petugas Dinas PU**), penjelasan jujur prinsip *Responsible AI* (*Human-in-the-Loop* & Edge AI di browser), status live sistem (`AI ONNX/Simulasi` & `MySQL TiDB`), serta kredit tim RoadSense AI (tanpa angka fiktif & tanpa testimoni).

---

### B. Halaman Masuk & Daftar (`/login`)
- Latar `#FAF6EC`, kartu bersih bergaris tepi `#0D87B3` / `#000000`, tombol `rounded-[8px]`, tanpa gradasi.
- 2 Tab:
  - **Masuk:** Input Email & Kata Sandi -> memanggil `POST /api/auth/login` -> redirect otomatis ke `/warga` (jika `citizen`) atau `/pu` (jika `pu_officer`).
  - **Daftar Masyarakat:** Input Nama Lengkap, Email, Kata Sandi -> memanggil `POST /api/auth/register` (selalu membuat role `citizen`, bukan `pu_officer`) -> otomatis login & redirect ke `/warga`.
- **Bagian "Masuk Cepat Akun Demo"** (sangat penting untuk juri & presentasi):
  - Tombol 1: **`Masuk Demo Masyarakat`** (`warga@roadsense.id`) -> langsung login & masuk `/warga`.
  - Tombol 2: **`Masuk Demo Petugas Dinas PU`** (`pu@roadsense.id`) -> langsung login & masuk `/pu`.
  - Tampilkan keterangan singkat email demo yang dipakai agar transparan.

---

### C. Portal Masyarakat Umum (`/warga` — Khusus Role `citizen`)
- **Proteksi Akses:** Jika belum login -> redirect `/login`. Jika login sebagai `pu_officer` -> tampilkan tautan/redirect ke `/pu`.
- **Tata Letak Mobile-First:**
  - Header ringkas (Logo `/logo.webp`, `"RoadSense AI"`, nama pengguna + badge `Masyarakat`, tombol `Keluar`).
  - **HP:** Navigasi tab bawah (*sticky bottom navigation bar*, 3 ikon + label jelas) agar nyaman dioperasikan satu tangan. **Desktop:** Tab navigasi horizontal bersih di atas.
- **3 Menu Khusus Masyarakat:**
  1. **Lapor Jalan:** Menggunakan komponen `RoadScanner` penuh (tanpa batas 1x, bisa upload/sampel, slider confidence, 3-lapis lokasi EXIF/GPS/Pin-Drop, tombol **Kirim Laporan** ke MySQL TiDB dengan otomatis menyertakan `reporter_id` & `reporter_name` dari sesi server).
  2. **Laporan Saya:** Memanggil `GET /api/reports?mine=1`, menampilkan daftar kartu laporan milik warga tersebut: thumbnail foto deteksi, nama jalan, skor prioritas, status saat ini (`Dilaporkan` / `Diverifikasi` / `Selesai Diperbaiki`), dan **catatan tindak lanjut dari Petugas Dinas PU** (jika sudah ada).
  3. **Peta Sekitar (Read-Only):** Menampilkan `PriorityMap` dalam mode `readOnly={true}` — warga bisa melihat sebaran titik kerusakan jalan dan filter urgensi untuk kewaspadaan berkendara, **TANPA** panel ubah status PU dan **TANPA** tombol Ekspor CSV.

---

### D. Portal Petugas Dinas PU (`/pu` — Khusus Role `pu_officer`)
- **Proteksi Akses:** Jika belum login -> redirect `/login`. Jika login sebagai `citizen` -> tolak & arahkan ke `/warga`.
- **Identitas Visual Berbeda dalam 1 Palet:**
  - Navigasi/Sidebar **hitam (`#000000`)** dengan garis aksen **`#0D87B3`**, teks utama `#FAF6EC`, teks sekunder `#C9D3D8` (sidebar di desktop, header gelap + bar navigasi ringkas di HP).
  - Area kerja utama tetap **`#FAF6EC`** agar peta Leaflet, tabel, dan kartu sangat mudah dibaca. Semua tombol `rounded-[8px]`, tanpa gradasi.
- **3 Menu Khusus Petugas Dinas PU:**
  1. **Peta & Verifikasi:** `PriorityMap` mode penuh PU (`readOnly={false}`) dilengkapi filter urgensi **dan** filter status PU (`Semua / Dilaporkan / Diverifikasi / Selesai Diperbaiki`), serta **Panel Verifikasi *Human-in-the-Loop*** (ubah status + tulis catatan petugas -> `PATCH /api/reports`).
  2. **Antrean Prioritas & Ekspor:** Daftar laporan terurut dari skor prioritas tertinggi (`Darurat` di atas) lengkap dengan tautan Google Maps dan tombol **Unduh CSV Dinas PU (13 Kolom)** (`exportCsv.ts`).
  3. **Analitik & Model AI:** `AnalyticsPanel` dengan styling baru (tanpa gradasi) menampilkan statistik aktual dari laporan di TiDB, distribusi 4 kelas `D00–D40`, metrik evaluasi dari `src/lib/modelMetrics.ts` (tanpa angka karangan), dan prinsip *Responsible AI*.

---

## 3. Spesifikasi Backend Auth & Database MySQL TiDB

1. **Tabel `users` & Pembaruan Aman `road_reports`:**
   - Tambahkan DDL tabel `users` ke `database/schema_tidb.sql` dan auto-ensure di `src/lib/db.ts`:
     ```sql
     CREATE TABLE IF NOT EXISTS users (
       id VARCHAR(64) PRIMARY KEY,
       name VARCHAR(120) NOT NULL,
       email VARCHAR(160) NOT NULL UNIQUE,
       password_hash VARCHAR(255) NOT NULL,
       role ENUM('citizen', 'pu_officer') NOT NULL DEFAULT 'citizen',
       created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     );
     ```
   - Tambahkan kolom `reporter_id VARCHAR(64) NULL` dan `reporter_name VARCHAR(120) NULL` pada `road_reports` secara **aman (non-destruktif)** agar 7 laporan yang sudah ada di TiDB **tidak terhapus** (cek `INFORMATION_SCHEMA.COLUMNS` atau tangani error kolom sudah ada saat `ALTER TABLE`).
   - Auto-seed 2 akun demo (jika belum ada di tabel `users`, plus fallback in-memory jika TiDB sedang mode lokal):
     - Warga: `warga@roadsense.id` / `warga123` (`role: "citizen"`, `name: "Warga Demo (Bandung)"`)
     - Petugas PU: `pu@roadsense.id` / `pu123` (`role: "pu_officer"`, `name: "Petugas Dinas PU Demo"`)
2. **Keamanan Sesi & Password (Nol Dependensi Tambahan):**
   - Gunakan modul bawaan Node.js `crypto`: `scryptSync` + random salt untuk hash password, `timingSafeEqual` untuk verifikasi, dan cookie `roadsense_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` di production) berisi payload `{ id, name, email, role, exp }` bertanda tangan HMAC-SHA256 (`process.env.AUTH_SECRET` dengan fallback deterministik aman untuk dev/demo).
3. **API Routes Baru & Proteksi RBAC:**
   - `POST /api/auth/register` — validasi nama, email, password >= 6 karakter, selalu set `role = "citizen"`.
   - `POST /api/auth/login` — verifikasi email & password (mendukung login akun TiDB maupun 2 akun demo), set cookie sesi.
   - `POST /api/auth/logout` — hapus cookie sesi.
   - `GET /api/auth/me` — kembalikan `{ user }` atau `{ user: null }`.
   - **Update `/api/reports`:**
     - `GET /api/reports`: jika query `?mine=1`, wajib ada sesi dan filter `reporter_id = session.id`.
     - `POST /api/reports`: wajib login (`401` jika belum login); tempelkan `reporter_id = session.id` dan `reporter_name = session.name` dari sesi server (abaikan field pelapor dari body client).
     - `PATCH /api/reports`: **WAJIB `session.role === "pu_officer"`**; kembalikan `401` jika belum login dan `403 Forbidden` jika `citizen` mencoba mengubah status PU.

---

## 4. Kriteria Selesai (Definition of Done) & Verifikasi

Sebelum menyelesaikan sesi di Antigravity IDE, wajib pastikan semua item ini lulus:
1. `npx tsc --noEmit` dan `npm run build` **LULUS 0 ERROR**.
2. Tidak ada satu pun class `bg-gradient-*` atau `linear-gradient` tersisa di codebase.
3. Seluruh tombol memakai sudut `8px`, font `Plus Jakarta Sans` (`400, 600, 800`), dan logo `/logo.webp` tampil tajam dan simetris di Header & Hero.
4. Pengujian end-to-end di `http://localhost:3000` (layar desktop & simulasi mobile 390px):
   - Landing page `/` -> coba 1x Demo -> setelah 1x terkunci & mengarah ke `/login`.
   - Login sebagai `warga@roadsense.id` -> masuk `/warga` -> kirim 1 laporan baru -> muncul di **Laporan Saya** -> buka **Peta Sekitar** pastikan tidak ada tombol ubah status PU / ekspor CSV -> uji `PATCH /api/reports` mengembalikan `403`.
   - Kembali ke `/` saat login -> tombol `Masuk` berubah menjadi `Buka Dasbor`.
   - Login sebagai `pu@roadsense.id` -> masuk `/pu` -> verifikasi laporan baru warga + isi catatan petugas PU -> refresh (`F5`) bertahan di MySQL TiDB -> login balik sebagai warga dan pastikan status + catatan PU tampil di **Laporan Saya** -> ekspor CSV berhasil.
5. Setelah semua lulus, cetak **Laporan Akhir Berbentuk Teks** mengikuti template di `ANTIGRAVITY_IDE_CONTEXT.md` (dilengkapi status halaman `/`, `/login`, `/warga`, `/pu`, RBAC, dan hasil cek mobile/desktop) agar user bisa langsung copy-paste kembali ke chat utama.
