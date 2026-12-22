/**
 * File konfigurasi terpusat untuk hasil evaluasi model (dari Youlanda & Gracia).
 * Setelah training YOLOv8n & uji 15-20 foto lokal selesai, cukup update angka di file ini!
 */
export const MODEL_METRICS = {
  architecture: "Ultralytics YOLOv8n (Transfer Learning -> ONNX FP32)",
  modelSize: "12,18 MB",
  datasetSource: "RDD2022 YOLO (7.000 Gambar India & Jepang: 5.000 Train / 1.000 Val / 1.000 Test)",
  confidenceThreshold: 0.4,
  nmsIouThreshold: 0.45,
  // Hasil uji aktual Test Set RDD2022 (Colab T4, 40 epochs, 22 Des 2026):
  rddTest: {
    statusLabel: "Hasil Uji Aktual Test Set RDD2022 (1.000 Gambar)",
    mAP50: "0.470",
    precision: "54,9%",
    recall: "46,8%",
    epochs: 40,
    inputSize: "640 × 640",
    perClassAp50: [
      { code: "D20" as const, name: "Retak Buaya", ap50: 64.8, label: "64,8%" },
      { code: "D40" as const, name: "Lubang Jalan", ap50: 45.7, label: "45,7%" },
      { code: "D00" as const, name: "Retak Memanjang", ap50: 42.1, label: "42,1%" },
      { code: "D10" as const, name: "Retak Melintang", ap50: 35.4, label: "35,4%" },
    ],
  },
  // Update angka di bawah ini setelah Gracia & Yency selesai uji 15-20 foto lokal:
  localValidation: {
    statusLabel: "Menunggu hasil uji 15–20 foto lapangan (Gracia & Yency)",
    totalImages: 20,
    precision: "Belum diuji",
    recall: "Belum diuji",
  },
};

export const BPS_NATIONAL_STATS = [
  {
    label: "Jalan Kab/Kota Rusak Berat (2024)",
    value: "~33%",
    source: "BPS / Databoks (2025)",
    tone: "text-red-700 bg-red-50 border-red-200",
  },
  {
    label: "Total Kecelakaan Lalu Lintas (2024)",
    value: "150.906",
    source: "Korlantas Polri / BPS (2024)",
    tone: "text-orange-700 bg-orange-50 border-orange-200",
  },
  {
    label: "Korban Meninggal Dunia (2024)",
    value: "26.839",
    source: "Korlantas Polri / BPS (2024)",
    tone: "text-amber-800 bg-amber-50 border-amber-200",
  },
  {
    label: "Dominasi Kendaraan Roda Dua",
    value: "> 75%",
    source: "Korlantas Polri (2024)",
    tone: "text-blue-700 bg-blue-50 border-blue-200",
  },
];

export const TEAM_MEMBERS = [
  {
    name: "Glen Vian Agus Cahya Tarigan",
    nim: "102022400308",
    campus: "S1 Sistem Informasi — Telkom University",
    role: "Project Lead & Web/Edge AI Developer",
  },
  {
    name: "Youlanda Nelva Haezer",
    nim: "2472058",
    campus: "Teknik Informatika — UK Maranatha",
    role: "AI / Computer Vision Engineer (YOLOv8n)",
  },
  {
    name: "Gracia Gebriella Sianturi",
    nim: "102022400331",
    campus: "S1 Sistem Informasi — Telkom University",
    role: "Data & Field Validation Lead (Penilai 1)",
  },
  {
    name: "Yency Wiradjaja",
    nim: "102022400139",
    campus: "S1 Sistem Informasi — Telkom University",
    role: "UI/UX, Slide & Video Lead (Penilai 2)",
  },
];
