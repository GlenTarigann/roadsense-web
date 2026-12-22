export type UserRole = "citizen" | "pu_officer";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type DamageCode = "D00" | "D10" | "D20" | "D40";

export type UrgencyCategory = "Aman" | "Rendah" | "Sedang" | "Tinggi" | "Darurat";

export type PuStatus = "Dilaporkan" | "Diverifikasi" | "Selesai Diperbaiki";

export interface DetectionBox {
  classId: number;
  code: DamageCode;
  label: string;
  confidence: number;
  /** Pixel coordinates on original image */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DamageCounts {
  D00: number;
  D10: number;
  D20: number;
  D40: number;
}

export interface ScoringResult {
  score: number;
  baseScore: number;
  areaBonus: number;
  maxD40AreaRatio: number;
  totalDamageAreaRatio: number;
  category: UrgencyCategory;
  hexColor: string;
  badgeClass: string;
  recommendation: string;
}

export interface RoadReport {
  id: string;
  nama_jalan: string;
  latitude: number;
  longitude: number;
  d40_lubang: number;
  d20_retak_buaya: number;
  d10_retak_melintang: number;
  d00_retak_memanjang: number;
  skor_prioritas: number;
  kategori_urgensi: UrgencyCategory;
  status_pu: PuStatus;
  avg_confidence: number;
  inference_ms: number;
  catatan?: string;
  thumbnail_url?: string;
  reporter_id?: string;
  reporter_name?: string;
  created_at: string;
}
