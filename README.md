# RoadSense AI — Prototipe Web (Next.js + YOLOv8n ONNX + MySQL TiDB + Vercel)

Aplikasi web **Edge / Client-Side AI** untuk mendeteksi 4 jenis kerusakan jalan (`D00`, `D10`, `D20`, `D40`), menghitung **Skor Prioritas (0–100)**, menyimpan laporan lintas perangkat ke **MySQL TiDB Cloud Serverless**, dan menyajikan **Peta Prioritas + Export CSV** untuk petugas **Dinas PU**.

---

## 1. Jalankan di Lokal (Laptop)
```powershell
npm install
npm run dev
```
Buka browser ke `http://localhost:3000`.

---

## 2. Pasang Model AI `best.onnx` dari Google Colab (Youlanda)
1. Letakkan file **`best.onnx`** (hasil `best.export(format="onnx", imgsz=640, opset=12, simplify=True)`) ke dalam folder:
   ```text
   public/models/best.onnx
   ```
2. Refresh halaman web → badge status di kanan atas otomatis berubah menjadi **`AI: YOLOv8n ONNX Aktif`**!
3. Update angka evaluasi (`mAP@50`, *Precision*, *Recall* + hasil uji 15–20 foto lokal) di file `src/lib/modelMetrics.ts`.

---

## 3. Pasang Foto Uji Lokal dari Gracia
1. Ganti/tambahkan 3–5 foto jalan terbaik di folder `public/samples/` (ukuran disarankan <300 KB).
2. Sesuaikan daftar titik awal (*seed data*) di `src/lib/seedData.ts`.

---

## 4. Sambungkan ke MySQL TiDB Cloud Serverless (Gratis Rp 0)
1. Login ke [TiDB Cloud Console](https://tidbcloud.com/) → buat cluster **Serverless (Free Tier)**.
2. Buka **SQL Editor** di cluster kamu → salin & jalankan seluruh isi file **`database/schema_tidb.sql`**.
3. Klik **Connect** di TiDB Cloud → catat `Host`, `Port (4000)`, `User`, dan `Password`.
4. Untuk uji lokal: salin `.env.example` menjadi **`.env.local`**, lalu isi 5 variabel TiDB:
   ```env
   TIDB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
   TIDB_PORT=4000
   TIDB_USER=xxxxx.root
   TIDB_PASSWORD=xxxxxxxx
   TIDB_DATABASE=roadsense_ai
   ```
5. Restart `npm run dev` → badge kanan atas otomatis berubah menjadi **`DB: MySQL TiDB Live`**!

---

## 5. Deploy Gratis ke Vercel (Aktif 24/7)
1. Push proyek ini (termasuk `public/models/best.onnx`) ke repository **GitHub**.
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repo GitHub.
3. Sebelum klik **Deploy**, buka bagian **Environment Variables** dan masukkan 5 variabel `TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE` yang sama.
4. Klik **Deploy** → selesai! Setiap laporan dari HP warga langsung tersimpan di MySQL TiDB dan muncul real-time di Peta Portal Dinas PU.
