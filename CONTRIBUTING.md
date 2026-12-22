# Panduan Kontribusi & Kolaborasi Tim (`CONTRIBUTING.md`)

Selamat datang di repository **RoadSense AI**!  
Agar web produksi yang sudah live di Vercel (`main`) **tetap stabil dan tidak pernah rusak**, seluruh perubahan dari anggota tim wajib mengikuti alur **Branch Baru -> Pull Request -> Cek Otomatis & Review -> Merge**.

---

## Aturan Utama (Wajib — Dikunci Otomatis oleh GitHub Ruleset)
1. **Branch `main` terkunci secara teknis (`GH013`).** Push langsung ke `main` akan ditolak otomatis oleh GitHub — semua perubahan **wajib** melalui **branch baru -> Pull Request -> lolos CI `Typecheck & Next.js Build` -> Review & Merge**.
2. **Dilarang meng-commit `.env.local`**, password database, atau file sensitif lainnya.
3. **Jaga Design System RoadSense AI:** 5 warna (`#FAF6EC`, `#156FB6`, `#0D87B3`, `#000000`, `#C9D3D8`), font `Plus Jakarta Sans`, sudut tombol `8px`, **tanpa gradasi**, mobile-first, 100% Bahasa Indonesia, tanpa angka/testimoni fiktif.
4. **Jaga Kontrak Teknis:** Jangan ubah urutan 4 kelas YOLO (`0:D00, 1:D10, 2:D20, 3:D40`), rumus Skor Prioritas, maupun proteksi RBAC (`PATCH /api/reports` khusus `pu_officer`).

---

## Langkah Kolaborasi (Step-by-Step)

### 1. Persiapan Pertama Kali di Laptop
1. Terima undangan (*Accept Invitation*) collaborator GitHub yang dikirim lewat email/notifikasi GitHub.
2. Clone repository & pasang dependensi:
   ```bash
   git clone https://github.com/GlenTarigann/roadsense-web.git
   cd roadsense-web
   npm install
   npm run dev
   ```
3. Buka `http://localhost:3000` untuk melihat aplikasi berjalan lokal.

### 2. Buat Branch Baru Sebelum Mulai Mengubah Kode
Selalu tarik versi terbaru `main` terlebih dahulu, lalu buat branch dengan nama yang jelas:
```bash
git checkout main
git pull origin main
git checkout -b ui/nama-perubahan-kamu
```
**Format penamaan branch:**
- `ui/...` -> perbaikan tampilan / tata letak HP & desktop (contoh: `ui/rapikan-kartu-laporan`)
- `feat/...` -> penambahan fitur baru (contoh: `feat/filter-tanggal-pu`)
- `fix/...` -> perbaikan bug (contoh: `fix/scroll-peta-mobile`)
- `data/...` -> pembaruan foto sampel atau angka validasi lokal (contoh: `data/validasi-foto-bandung`)

### 3. Uji Kode Sebelum Push (Wajib Lulus 0 Error!)
Setelah selesai mengedit, jalankan pengecekan berikut di terminal:
```bash
npx tsc --noEmit
npm run build
```
Pastikan keduanya lulus **0 error**, dan cek tampilan di browser pada mode **Desktop** serta **HP (`DevTools -> 390px`)**.

### 4. Commit & Push Branch Kamu
```bash
git status
# Pastikan tidak ada .env.local atau file yang tidak berhubungan!

git add .
git commit -m "ui: deskripsi singkat apa yang diubah"
git push -u origin ui/nama-perubahan-kamu
```

### 5. Buka Pull Request (PR) di GitHub
1. Buka `https://github.com/GlenTarigann/roadsense-web` -> klik tombol **"Compare & pull request"** yang muncul di bagian atas.
2. Pastikan arahnya benar: **`base: main` <- `compare: ui/nama-perubahan-kamu`**.
3. Isi **template checklist Pull Request** (ringkasan perubahan + screenshot HP/Desktop jika mengubah UI).
4. Klik **Create pull request**.
5. Tunggu 2 pengecekan otomatis selesai hijau ✅:
   - **GitHub Actions CI (`Build & Typecheck`)** -> memastikan `tsc --noEmit` & `npm run build` lulus.
   - **Vercel Preview Deployment** -> menghasilkan link preview sementara khusus branch kamu agar bisa dites langsung di HP!
6. Minta review dari Project Lead -> setelah disetujui (**Approved**) dan di-merge ke `main`, Vercel otomatis men-deploy pembaruan ke URL produksi!

---

## Panduan Jika Kamu Memakai AI Assistant (Antigravity / Cursor / Copilot)
Lampirkan atau suruh AI membaca file berikut sebelum mulai mengedit:
- `README.md` (gambaran umum + Design System)
- `CONTRIBUTING.md` (aturan branch & PR)
- `VERSIONING_AND_RELEASE_GUIDE.md` (aturan versi & rilis)
