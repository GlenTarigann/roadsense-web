import type {
  DamageCode,
  DamageCounts,
  DetectionBox,
  ScoringResult,
  UrgencyCategory,
} from "./types";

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

export interface PriorityScoreOptions {
  boxes?: DetectionBox[];
  imageWidth?: number;
  imageHeight?: number;
  maxD40AreaRatio?: number;
  totalDamageAreaRatio?: number;
}

/**
 * Rumus Skor Prioritas RoadSense AI (v1.2.0 — Area-Aware):
 * Base  = 40*D40 + 30*D20 + 15*D10 + 15*D00
 * Bonus = +45 (1 lubang D40 >= 25% luas frame), +25 (lubang D40 >= 12% luas frame),
 *         atau +20 (total area kerusakan >= 25% luas frame)
 * Skor  = min(100, Base + Bonus)
 */
export function computePriorityScore(
  counts: DamageCounts,
  options?: PriorityScoreOptions
): ScoringResult {
  const baseScore =
    counts.D40 * 40 +
    counts.D20 * 30 +
    counts.D10 * 15 +
    counts.D00 * 15;

  let maxD40AreaRatio = 0;
  let totalDamageAreaRatio = 0;

  const imgArea =
    options?.imageWidth && options?.imageHeight
      ? options.imageWidth * options.imageHeight
      : 0;

  if (options?.boxes && imgArea > 0) {
    let totalBoxArea = 0;
    for (const box of options.boxes) {
      const ratio = Math.max(0, (box.width * box.height) / imgArea);
      totalBoxArea += ratio;
      if (box.code === "D40" && ratio > maxD40AreaRatio) {
        maxD40AreaRatio = ratio;
      }
    }
    totalDamageAreaRatio = Math.min(1, totalBoxArea);
    maxD40AreaRatio = Math.min(1, maxD40AreaRatio);
  } else {
    if (counts.D40 > 0 && Number.isFinite(options?.maxD40AreaRatio)) {
      maxD40AreaRatio = Math.min(1, Math.max(0, Number(options?.maxD40AreaRatio)));
    }
    const totalCount = counts.D40 + counts.D20 + counts.D10 + counts.D00;
    if (totalCount > 0 && Number.isFinite(options?.totalDamageAreaRatio)) {
      totalDamageAreaRatio = Math.min(1, Math.max(0, Number(options?.totalDamageAreaRatio)));
    }
  }

  let areaBonus = 0;
  if (counts.D40 > 0 && maxD40AreaRatio >= 0.25) {
    areaBonus = 45;
  } else if (counts.D40 > 0 && maxD40AreaRatio >= 0.12) {
    areaBonus = 25;
  } else if (totalDamageAreaRatio >= 0.25 && baseScore > 0) {
    areaBonus = 20;
  }

  const score = Math.min(100, Math.max(0, baseScore + areaBonus));

  let category: UrgencyCategory = "Aman";
  let recommendation = "Jalan baik — tidak terdeteksi kerusakan signifikan.";

  if (score >= 81) {
    category = "Darurat";
    recommendation =
      counts.D40 > 0
        ? "Lubang jalan berat/luas terdeteksi — risiko kecelakaan tinggi, prioritaskan penambalan segera (URC Bina Marga)."
        : "Risiko kecelakaan tinggi — prioritaskan penanganan segera (URC Bina Marga).";
  } else if (score >= 56) {
    category = "Tinggi";
    recommendation =
      counts.D40 > 0
        ? "Lubang jalan cukup besar/berisiko — jadwalkan penambalan (patching) dalam 1–2 minggu."
        : "Kerusakan serius — jadwalkan perbaikan cepat dalam 1–2 minggu.";
  } else if (score >= 26) {
    category = "Sedang";
    recommendation =
      counts.D40 > 0
        ? "Terdeteksi lubang jalan — jadwalkan penambalan aspal (patching) sebelum semakin melebar."
        : "Perawatan preventif (sealing retak) agar tidak berkembang menjadi lubang.";
  } else if (score >= 1) {
    category = "Rendah";
    recommendation = "Kerusakan awal — cukup lakukan pemantauan berkala.";
  }

  return {
    score,
    baseScore,
    areaBonus,
    maxD40AreaRatio: Number(maxD40AreaRatio.toFixed(4)),
    totalDamageAreaRatio: Number(totalDamageAreaRatio.toFixed(4)),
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
