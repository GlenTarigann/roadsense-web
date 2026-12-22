import type { DamageCode, DamageCounts, ScoringResult, UrgencyCategory } from "./types";

export const CLASS_META: Record<
  number,
  {
    code: DamageCode;
    name: string;
    english: string;
    weight: number;
    color: string;
    desc: string;
  }
> = {
  0: {
    code: "D00",
    name: "Retak Memanjang",
    english: "Longitudinal Crack",
    weight: 15,
    color: "#2563EB",
    desc: "Garis retak lurus memanjang searah laju kendaraan (kerusakan awal).",
  },
  1: {
    code: "D10",
    name: "Retak Melintang",
    english: "Transverse Crack",
    weight: 15,
    color: "#CA8A04",
    desc: "Garis retak memotong melebar ke samping badan jalan (kerusakan sedang).",
  },
  2: {
    code: "D20",
    name: "Retak Buaya",
    english: "Alligator Crack",
    weight: 30,
    color: "#EA580C",
    desc: "Retakan pecah-pecah saling menyambung (pondasi jalan mulai rusak).",
  },
  3: {
    code: "D40",
    name: "Lubang Jalan",
    english: "Pothole",
    weight: 40,
    color: "#DC2626",
    desc: "Cekungan/lubang menganga di aspal (bahaya kecelakaan tertinggi).",
  },
};

/**
 * Rumus resmi RoadSense AI (sesuai Proposal & CONTEXT_ROADSENSE_AI.md):
 * Skor = min(100, 40*D40 + 30*D20 + 15*D10 + 15*D00)
 */
export function computePriorityScore(counts: DamageCounts): ScoringResult {
  const raw =
    counts.D40 * 40 +
    counts.D20 * 30 +
    counts.D10 * 15 +
    counts.D00 * 15;
  const score = Math.min(100, Math.max(0, raw));

  let category: UrgencyCategory = "Aman";
  let recommendation = "Jalan baik — tidak terdeteksi kerusakan signifikan.";

  if (score >= 81) {
    category = "Darurat";
    recommendation =
      "Risiko kecelakaan tinggi — prioritaskan penambalan segera (URC Bina Marga).";
  } else if (score >= 56) {
    category = "Tinggi";
    recommendation =
      "Kerusakan serius — jadwalkan perbaikan cepat dalam 1–2 minggu.";
  } else if (score >= 26) {
    category = "Sedang";
    recommendation =
      "Perawatan preventif (sealing retak) agar tidak berkembang menjadi lubang.";
  } else if (score >= 1) {
    category = "Rendah";
    recommendation = "Kerusakan awal — cukup lakukan pemantauan berkala.";
  }

  return {
    score,
    category,
    hexColor: getUrgencyColor(category),
    badgeClass: getUrgencyBadgeClass(category),
    recommendation,
  };
}

export function getUrgencyColor(category: UrgencyCategory): string {
  switch (category) {
    case "Darurat":
      return "#DC2626";
    case "Tinggi":
      return "#EA580C";
    case "Sedang":
      return "#CA8A04";
    default:
      return "#16A34A";
  }
}

export function getUrgencyBadgeClass(category: UrgencyCategory): string {
  switch (category) {
    case "Darurat":
      return "bg-red-100 text-red-800 border-red-300";
    case "Tinggi":
      return "bg-orange-100 text-orange-800 border-orange-300";
    case "Sedang":
      return "bg-amber-100 text-amber-800 border-amber-300";
    default:
      return "bg-emerald-100 text-emerald-800 border-emerald-300";
  }
}

export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "Selesai Diperbaiki":
      return "bg-emerald-100 text-emerald-800 border-emerald-300";
    case "Diverifikasi":
      return "bg-blue-100 text-blue-800 border-blue-300";
    default:
      return "bg-slate-100 text-slate-700 border-slate-300";
  }
}
