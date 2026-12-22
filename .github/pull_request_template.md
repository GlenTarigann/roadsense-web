## Ringkasan Perubahan
<!-- Jelaskan secara singkat apa yang diubah dan mengapa -->
- 

## Jenis Perubahan
- [ ] Perbaikan UI/UX (`ui/`)
- [ ] Fitur baru (`feat/`)
- [ ] Perbaikan bug (`fix/`)
- [ ] Pembaruan foto sampel / data validasi (`data/`)

## Checklist Wajib Sebelum Review
- [ ] Perubahan dibuat di branch terpisah (bukan push langsung ke `main`).
- [ ] `npx tsc --noEmit` dan `npm run build` lulus **0 error**.
- [ ] Sudah dicek tampilannya di layar **HP (`~390px`)** dan **Desktop** (0 horizontal overflow).
- [ ] Tetap mematuhi Design System (5 warna resmi, `Plus Jakarta Sans`, sudut tombol `8px`, **tanpa gradasi**, Bahasa Indonesia, tanpa angka/testimoni fiktif).
- [ ] Tidak ada file `.env.local`, password, atau kredensial yang ikut ter-commit.
- [ ] Tidak merusak deteksi `best.onnx`, rumus Skor Prioritas, maupun proteksi RBAC (`/warga` & `/pu`).

## Bukti Visual / Link Preview (Opsional untuk Perubahan UI)
<!-- Tempel screenshot HP/Desktop atau catatan pengujian di Vercel Preview URL -->
