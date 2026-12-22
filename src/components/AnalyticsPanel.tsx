"use client";

import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Cpu,
  Database,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  BPS_NATIONAL_STATS,
  MODEL_METRICS,
  TEAM_MEMBERS,
} from "@/lib/modelMetrics";
import { CLASS_META } from "@/lib/scoring";
import type { RoadReport } from "@/lib/types";

interface AnalyticsPanelProps {
  reports: RoadReport[];
  dbSource: "tidb" | "fallback";
  onnxStatus: "ready" | "missing" | "checking";
}

export default function AnalyticsPanel({
  reports,
  dbSource,
  onnxStatus,
}: AnalyticsPanelProps) {
  const totalReports = reports.length;
  const daruratCount = reports.filter((r) => r.kategori_urgensi === "Darurat").length;
  const verifiedCount = reports.filter(
    (r) => r.status_pu === "Diverifikasi" || r.status_pu === "Selesai Diperbaiki"
  ).length;
  const avgScore =
    totalReports > 0
      ? Math.round(reports.reduce((acc, r) => acc + r.skor_prioritas, 0) / totalReports)
      : 0;

  const totals = {
    D40: reports.reduce((a, r) => a + r.d40_lubang, 0),
    D20: reports.reduce((a, r) => a + r.d20_retak_buaya, 0),
    D10: reports.reduce((a, r) => a + r.d10_retak_melintang, 0),
    D00: reports.reduce((a, r) => a + r.d00_retak_memanjang, 0),
  };
  const maxClassCount = Math.max(1, totals.D40, totals.D20, totals.D10, totals.D00);

  return (
    <div className="space-y-6">
      {/* KPI Ringkas dari Data Aktual TiDB */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-4">
          <p className="text-xs font-semibold text-[#000000]/75">Total Titik Terpantau</p>
          <p className="text-3xl font-extrabold text-[#000000] mt-1">{totalReports}</p>
          <p className="text-[11px] text-[#000000]/65 mt-1">
            Sumber: {dbSource === "tidb" ? "Server Cloud" : "Mode Lokal"}
          </p>
        </div>
        <div className="bg-[#FAF6EC] rounded-[8px] border-2 border-red-600 p-4">
          <p className="text-xs font-semibold text-red-700">Prioritas Darurat</p>
          <p className="text-3xl font-extrabold text-red-700 mt-1">{daruratCount}</p>
          <p className="text-[11px] text-[#000000]/65 mt-1">Skor 81–100 (URC segera)</p>
        </div>
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-4">
          <p className="text-xs font-semibold text-[#000000]/75">Rata-rata Skor Bahaya</p>
          <p className="text-3xl font-extrabold text-[#156FB6] mt-1">{avgScore}</p>
          <p className="text-[11px] text-[#000000]/65 mt-1">Dari skala maksimum 100</p>
        </div>
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#000000] p-4">
          <p className="text-xs font-semibold text-[#000000]">Diverifikasi / Selesai PU</p>
          <p className="text-3xl font-extrabold text-[#0D87B3] mt-1">{verifiedCount}</p>
          <p className="text-[11px] text-[#000000]/65 mt-1">Alur Human-in-the-Loop</p>
        </div>
      </div>

      {/* Distribusi 4 Kelas & Konteks BPS 2024 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5">
          <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
            Distribusi 4 Kelas Kerusakan Jalan Terdeteksi (RDD2022)
          </h3>
          <div className="space-y-3.5">
            {[3, 2, 1, 0].map((cid) => {
              const meta = CLASS_META[cid];
              const count = totals[meta.code];
              const pct = Math.round((count / maxClassCount) * 100);
              return (
                <div key={meta.code}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#000000]">
                      <span
                        className="inline-block px-1.5 py-0.5 rounded-[4px] text-[10px] font-extrabold text-white mr-1.5"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.code}
                      </span>
                      {meta.name} (Bobot {meta.weight})
                    </span>
                    <span className="font-extrabold text-[#000000] tabular-nums">
                      {count} deteksi
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#000000]/10 rounded-[8px] overflow-hidden">
                    <div
                      className="h-full transition-[width]"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5">
          <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
            Konteks Urgensi Nasional (BPS & Korlantas 2024)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
            {BPS_NATIONAL_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-[8px] border border-[#0D87B3]/50 p-3.5 bg-[#FAF6EC]"
              >
                <p className="text-[11px] font-semibold text-[#000000]/75">{stat.label}</p>
                <p className="text-2xl font-extrabold text-[#000000] mt-1">{stat.value}</p>
                <p className="text-[10px] text-[#000000]/65 mt-1">{stat.source}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#000000]/70 mt-3 leading-relaxed">
            Sumber:{" "}
            <a
              href="https://www.bps.go.id/id/publication/2025/12/01/ed7ff73d58fc0719ee3df145/statistik-transportasi-darat-2024.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#156FB6] underline font-semibold"
            >
              Publikasi BPS — Statistik Transportasi Darat 2024
            </a>{" "}
            (SDG 9 & SDG 11).
          </p>
        </div>
      </div>

      {/* Transparansi Model & Responsible AI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
            Transparansi Model & Evaluasi AI
          </h3>
          <div className="text-xs text-[#000000] space-y-1.5 rounded-[8px] p-3.5 border border-[#0D87B3]/40">
            <p>
              <strong>Model:</strong> {MODEL_METRICS.architecture} ({MODEL_METRICS.modelSize})
            </p>
            <p>
              <strong>Dataset:</strong> {MODEL_METRICS.datasetSource}
            </p>
            <p>
              <strong>Status di Browser:</strong>{" "}
              <span className="font-extrabold">
                {onnxStatus === "ready"
                  ? "YOLOv8n ONNX Aktif"
                  : "Menunggu best.onnx (Mode Simulasi UI)"}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#156FB6]" aria-hidden="true" />
              <strong>Penyimpanan Data:</strong> Server Cloud (
              {dbSource === "tidb" ? "Terhubung" : "Mode Lokal"})
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
            <div className="rounded-[8px] border border-[#0D87B3]/50 p-3">
              <p className="text-[11px] font-semibold text-[#000000]/70">mAP@50</p>
              <p className="text-xl font-extrabold text-[#156FB6] mt-0.5">
                {MODEL_METRICS.rddTest.mAP50}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#0D87B3]/50 p-3">
              <p className="text-[11px] font-semibold text-[#000000]/70">Precision</p>
              <p className="text-xl font-extrabold text-[#000000] mt-0.5">
                {MODEL_METRICS.rddTest.precision}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#0D87B3]/50 p-3">
              <p className="text-[11px] font-semibold text-[#000000]/70">Recall</p>
              <p className="text-xl font-extrabold text-[#000000] mt-0.5">
                {MODEL_METRICS.rddTest.recall}
              </p>
            </div>
          </div>

          <div className="rounded-[8px] border border-[#0D87B3]/40 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold text-[#000000]">AP@50 per Kelas (Test Set RDD2022)</p>
              <span className="text-[11px] text-[#000000]/65 tabular-nums">
                {MODEL_METRICS.rddTest.epochs} epochs • {MODEL_METRICS.rddTest.inputSize}
              </span>
            </div>
            <div className="space-y-2 tabular-nums">
              {MODEL_METRICS.rddTest.perClassAp50.map((cls) => (
                <div key={cls.code}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-[#000000]">
                      <strong>{cls.code}</strong> {cls.name}
                    </span>
                    <span className="font-extrabold text-[#000000]">{cls.label}</span>
                  </div>
                  <div className="w-full h-2 bg-[#000000]/10 rounded-[8px] overflow-hidden">
                    <div
                      className="h-full bg-[#156FB6] transition-[width]"
                      style={{ width: `${Math.min(100, cls.ap50)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#000000]/65 pt-1 border-t border-[#0D87B3]/25">
              <strong>Validasi Lapangan Lokal:</strong> {MODEL_METRICS.localValidation.statusLabel}
            </p>
          </div>
        </div>

        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
            Prinsip Responsible AI & Sitasi Sumber
          </h3>
          <ul className="text-xs text-[#000000]/85 space-y-2 leading-relaxed">
            <li>
              <strong>1. Privacy-by-Design:</strong> Inferensi AI berjalan lokal di browser
              pengguna; pengambilan foto uji menghindari wajah pejalan kaki & plat nomor.
            </li>
            <li>
              <strong>2. Keterbatasan Teknis:</strong> Kamera RGB tidak akurat saat gelap tanpa
              penerangan atau lubang tertutup genangan air keruh, serta tidak mengukur kedalaman
              lubang dalam sentimeter.
            </li>
            <li>
              <strong>3. Human-in-the-Loop:</strong> Hasil AI bersifat{" "}
              <em>decision support</em>. Petugas Dinas PU wajib memverifikasi foto & lokasi di
              Portal Dinas PU sebelum pengerahan tim lapangan.
            </li>
          </ul>
          <div className="pt-2 border-t border-[#0D87B3]/30 text-[11px] text-[#000000]/75 space-y-1">
            <p className="font-extrabold text-[#000000] flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-[#156FB6]" aria-hidden="true" /> Sitasi Dataset
              & Tools Terbuka:
            </p>
            <p>• RDD2022 (Arya et al., Sekilab): DOI 10.6084/m9.figshare.21431547</p>
            <p>• Ultralytics YOLOv8, ONNX Runtime Web, & OpenStreetMap / Leaflet</p>
          </div>
        </div>
      </div>

      {/* Tim Pengembang */}
      <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5">
        <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
          Tim Pengembang — RoadSense AI (Bootcamp Intel AI 2026)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TEAM_MEMBERS.map((m) => (
            <div key={m.nim} className="rounded-[8px] border border-[#0D87B3]/40 p-3.5 text-xs">
              <p className="font-extrabold text-[#000000]">{m.name}</p>
              <p className="font-mono text-[11px] text-[#000000]/65 mt-0.5">NIM: {m.nim}</p>
              <p className="text-[11px] text-[#000000]/80 mt-1">{m.campus}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
