# PANDUAN VERSIONING, BRANCHING & RILIS — `roadsense-web`

> **Repository GitHub Resmi:** `https://github.com/GlenTarigann/roadsense-web.git`  
> **Target Pembaca:** Anggota Tim RoadSense AI & **AI Assistant** (Antigravity IDE, Copilot, Cursor, dll.) yang akan membantu pengembangan lanjutan (`v1.0.1`, `v1.1.0`, `v2.0.0`, dst.).

---

## 1. Instruksi Wajib untuk AI Assistant (Baca Sebelum Melakukan Upgrade!)

Setiap kali kamu (AI Agent) diminta mengerjakan perbaikan, fitur baru, atau rilis versi baru di `roadsense-web/`:

1. **Branch `main` TERKUNCI oleh GitHub Ruleset (`GH013`):**
   - **JANGAN PERNAH** menyarankan `git push origin main` langsung! GitHub otomatis menolak push langsung ke `main` dengan `GH013: Repository rule violations`.
   - **SELALU** kerjakan perubahan (termasuk bump versi `package.json` & `CHANGELOG.md`) di **branch baru** (`feat/...`, `ui/...`, `fix/...`, `release/...`), push branch tersebut, buka **Pull Request ke `main`**, tunggu status check **`Typecheck & Next.js Build`** hijau ✅ (serta Vercel Preview URL lulus cek), lalu **Merge PR** di GitHub!
2. **Wajib patuhi Semantic Versioning (`vMAJOR.MINOR.PATCH`):**
   - **`PATCH` (`1.0.0 -> 1.0.1`):** Perbaikan bug kecil, typo, penyempurnaan responsif CSS, atau penggantian gambar sampel tanpa fitur baru.
   - **`MINOR` (`1.0.0 -> 1.1.0`):** Penambahan fitur baru, update data evaluasi lokal (`modelMetrics.ts`), peningkatan UI/UX baru, atau penambahan endpoint baru yang tetap kompatibel ke belakang.
   - **`MAJOR` (`1.x.x -> 2.0.0`):** Perubahan arsitektur besar, *retraining/fine-tuning* model AI generasi baru dengan kontrak berbeda, atau perubahan skema database besar.
3. **4 Hal yang Wajib Sinkron Saat Rilis Versi Baru:**
   - Perbarui `"version"` di `package.json`.
   - Tambahkan catatan perubahan di `CHANGELOG.md` (urut terbaru di paling atas, Bahasa Indonesia singkat dan faktual).
   - Pastikan `npx tsc --noEmit` dan `npm run build` lulus **0 error**, serta `.env.local` & `.agents/` **TIDAK** ikut ter-stage di `git status`.
   - Buat **annotated Git Tag** (`git tag -a vX.Y.Z -m "..."`) dan push tag ke GitHub (`git push origin vX.Y.Z`).
4. **Aturan Keamanan & Non-Destruktif:**
   - Jangan pernah mengubah migrasi database secara destruktif (`DROP TABLE` / hapus data produksi warga).
   - Jangan pernah menghapus 2 akun demo (`warga@roadsense.id`, `pu@roadsense.id`) selama masa evaluasi/demo.
   - Jangan pernah meng-commit kredensial, password DB, atau `AUTH_SECRET`.
   - Tetap patuhi Design System RoadSense AI (5 warna `#FAF6EC`, `#156FB6`, `#0D87B3`, `#000000`, `#C9D3D8`, `Plus Jakarta Sans`, tombol `8px`, 0 gradasi, 100% Bahasa Indonesia, tanpa angka/testimoni fiktif).

---

## 2. Alur Kerja Branching GitHub + Preview Vercel

```text
main (Production Live — selalu stabil, otomatis deploy ke URL utama Vercel)
  ├── tag: v1.0.0  (Rilis Pertama — 22 Des 2026)
  ├── branch: ui/polish-mobile     --> Push --> Vercel Preview URL --> Merge PR --> tag: v1.0.1
  ├── branch: feat/local-metrics   --> Push --> Vercel Preview URL --> Merge PR --> tag: v1.1.0
  └── branch: feat/model-v2-indo   --> Push --> Vercel Preview URL --> Merge PR --> tag: v2.0.0
```

**Keuntungan alur ini di Vercel (100% Gratis):**
- Setiap branch yang di-push ke GitHub otomatis mendapatkan **Preview URL tersendiri** dari Vercel untuk dites di HP & laptop sebelum masuk ke web utama (`main`).
- Jika ada bug setelah merge ke `main`, kamu bisa **Rollback 1-klik** ke rilis sebelumnya (`v1.0.0`) lewat dashboard *Vercel -> Deployments -> Promote to Production*, atau kembali lewat Git Tag `v1.0.0`.

---

## 3. Panduan Rilis Pertama (`v1.0.0`) ke GitHub & Vercel

### Langkah 3.1 — Push Awal `v1.0.0` dari Folder `roadsense-web/`
Jalankan di PowerShell:

```powershell
cd "d:\SEMESTER 5\BOOTCAMP INTEL AI\Final Project Bootcamp\roadsense-web"

git init
git status
```
> **CEK WAJIB:** Pastikan `.env.local`, `node_modules/`, `.next/`, dan `.agents/` **TIDAK MUNCUL** di daftar `git status`.

Lanjutkan commit, push ke `main`, dan tandai sebagai **`v1.0.0`**:
```powershell
git add .
git commit -m "release: v1.0.0 RoadSense AI (YOLOv8n ONNX, RBAC 4 halaman, reverse geocoding, cloud DB)"
git branch -M main
git remote add origin https://github.com/GlenTarigann/roadsense-web.git
git push -u origin main

# Tandai commit produksi pertama sebagai versi v1.0.0
git tag -a v1.0.0 -m "RoadSense AI v1.0.0 - Rilis Produksi Pertama"
git push origin v1.0.0
```

### Langkah 3.2 — (Opsional Tapi Rapi) Buat GitHub Release `v1.0.0`
1. Buka `https://github.com/GlenTarigann/roadsense-web/releases/new`.
2. Klik **Choose a tag** -> pilih **`v1.0.0`**.
3. **Release title:** `RoadSense AI v1.0.0 — Rilis Produksi Pertama`.
4. Copy-paste isi bagian `[1.0.0]` dari `CHANGELOG.md` ke deskripsi -> klik **Publish release**.

### Langkah 3.3 — Invite Collaborator Tim (Untuk Kolaborasi UI/UX)
1. Buka `https://github.com/GlenTarigann/roadsense-web/settings/access`.
2. Klik **Add people** -> undang akun GitHub anggota tim (Youlanda, Gracia, Yency).

### Langkah 3.4 — Deploy `v1.0.0` ke Vercel
1. Buat `AUTH_SECRET` acak di PowerShell:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Buka `https://vercel.com` -> **Add New... -> Project** -> Import `GlenTarigann/roadsense-web`.
3. Isi **6 Environment Variables**:
   - `TIDB_HOST`
   - `TIDB_PORT` = `4000`
   - `TIDB_USER`
   - `TIDB_PASSWORD`
   - `TIDB_DATABASE` = `roadsense_ai`
   - `AUTH_SECRET` = *(string acak dari langkah 1)*
4. Klik **Deploy**.

---

## 4. Alur Standar Saat Melakukan Upgrade (Contoh: `v1.0.0` -> `v1.1.0`)

### Untuk Anggota Tim / Developer (dan AI di Antigravity IDE)
> **Aturan Aktif di Repo Ini:** Branch `main` dilindungi oleh GitHub Ruleset (**wajib Pull Request** + **wajib lolos CI `Typecheck & Next.js Build`**). Push langsung ke `main` akan ditolak (`GH013`).

1. **Ambil kode terbaru dari `main` & buat branch baru:**
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feat/nama-perubahan
   ```
   *(Konvensi nama branch: `feat/...` untuk fitur baru, `ui/...` untuk perbaikan tampilan, `fix/...` untuk perbaikan bug, `data/...` untuk update foto sampel/metrik).*
2. **Kerjakan perubahan + langsung bump versi di branch tersebut (`package.json` & `CHANGELOG.md`):**
   ```powershell
   npx tsc --noEmit && npm run build
   ```
3. **Commit & Push branch baru ke GitHub:**
   ```powershell
   git add .
   git commit -m "feat: deskripsi singkat perubahan (v1.1.0)"
   git push -u origin feat/nama-perubahan
   ```
4. **Buka Pull Request (PR) -> Tunggu CI Hijau ✅ -> Merge di GitHub:**
   - Buka link PR yang muncul di GitHub (`base: main` <- `compare: feat/nama-perubahan`).
   - Pastikan check **`Typecheck & Next.js Build`** hijau ✅ dan cek **Vercel Preview URL**.
   - Klik **Merge pull request** -> Vercel otomatis deploy versi baru ke URL produksi!
5. **Sinkronkan `main` lokal & Buat Git Tag Rilis (`v1.1.0`):**
   ```powershell
   git checkout main
   git pull origin main
   git tag -a v1.1.0 -m "RoadSense AI v1.1.0 - Ringkasan perubahan"
   git push origin v1.1.0
   ```

### Cara Cepat Jika Terlanjur Commit di `main` Lokal (Kena Error `GH013`)
Jika kamu atau AI tidak sengaja sudah `git commit` di lokal `main` lalu gagal `git push origin main`:
```powershell
# 1. Pindahkan commit ke branch baru & push branch tersebut
git checkout -b release/v1.1.0
git push -u origin release/v1.1.0

# 2. Kembalikan main lokal agar sejajar dengan origin/main
git checkout main
git reset --hard origin/main

# 3. Buka Pull Request di GitHub (release/v1.1.0 -> main), tunggu CI hijau, lalu Merge!
# 4. Setelah Merge di GitHub, tarik main terbaru & push tag versi:
git pull origin main
git tag -a v1.1.0 -m "RoadSense AI v1.1.0"
git push origin v1.1.0
```

---

## 5. Prompt Singkat untuk Meminta AI Melakukan Upgrade Versi

Saat ingin menyuruh AI di Antigravity IDE membuat versi baru di masa depan, cukup ketik:
```text
Baca VERSIONING_AND_RELEASE_GUIDE.md dan CHANGELOG.md. Buat branch baru untuk [jelaskan fitur/perbaikan], kerjakan sesuai Design System RoadSense AI, pastikan `tsc --noEmit` dan `npm run build` lulus 0 error, lalu siapkan bump versi (package.json + CHANGELOG.md) serta perintah git push & tag untuk rilis v1.x.x.
```
