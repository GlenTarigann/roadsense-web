"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Download,
  ExternalLink,
  Home,
  ListOrdered,
  LogOut,
  Map as MapIcon,
  RefreshCw,
} from "lucide-react";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import { downloadReportsCsv } from "@/lib/exportCsv";
import { getStatusBadgeClass, getUrgencyBadgeClass } from "@/lib/scoring";
import { checkOnnxModelStatus } from "@/lib/yoloOnnx";
import type { PuStatus, RoadReport, SessionUser } from "@/lib/types";

const PriorityMap = dynamic(() => import("@/components/PriorityMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] flex items-center justify-center text-sm text-[#000000]/70">
      Memuat Peta Prioritas Dinas PU…
    </div>
  ),
});

type PuTab = "peta" | "antrean" | "analitik";

interface PuPortalProps {
  user: SessionUser;
}

export default function PuPortal({ user }: PuPortalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PuTab>("peta");
  const [reports, setReports] = useState<RoadReport[]>([]);
  const [dbSource, setDbSource] = useState<"tidb" | "fallback">("fallback");
  const [onnxStatus, setOnnxStatus] = useState<"ready" | "missing" | "checking">("checking");

  const loadReports = useCallback(async () => {
    try {
      const resp = await fetch("/api/reports", { cache: "no-store" });
      const data = await resp.json();
      setDbSource(data.source === "tidb" ? "tidb" : "fallback");
      if (Array.isArray(data.reports)) {
        setReports(data.reports);
      }
    } catch {
      setDbSource("fallback");
    }
  }, []);

  useEffect(() => {
    loadReports();
    checkOnnxModelStatus().then(setOnnxStatus);
  }, [loadReports]);

  const handleUpdateStatus = async (id: string, status: PuStatus, catatan?: string) => {
    const payload: { id: string; status_pu: PuStatus; catatan?: string } = {
      id,
      status_pu: status,
    };
    if (catatan !== undefined) payload.catatan = catatan;

    const resp = await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      throw new Error(errData.error || "Gagal menyimpan verifikasi ke database.");
    }

    setReports((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status_pu: status, ...(catatan !== undefined ? { catatan } : {}) }
          : r
      )
    );
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const sortedReports = useMemo(
    () => [...reports].sort((a, b) => b.skor_prioritas - a.skor_prioritas),
    [reports]
  );

  const navItems: { id: PuTab; label: string; icon: typeof MapIcon }[] = [
    { id: "peta", label: "Peta & Verifikasi", icon: MapIcon },
    { id: "antrean", label: "Antrean & Ekspor CSV", icon: ListOrdered },
    { id: "analitik", label: "Analitik & Model AI", icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF6EC] text-[#000000]">
      {/* Sidebar Hitam Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col justify-between bg-[#000000] text-[#FAF6EC] border-r-4 border-[#0D87B3] p-5">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.webp"
              alt="Logo RoadSense AI"
              width={38}
              height={38}
              className="w-9 h-9 object-contain"
            />
            <div className="leading-tight">
              <span translate="no" className="text-base font-extrabold text-[#FAF6EC] block">
                RoadSense AI
              </span>
              <span className="text-[11px] font-semibold text-[#0D87B3]">
                Portal Petugas Dinas PU
              </span>
            </div>
          </Link>

          <div className="rounded-[8px] border border-[#0D87B3]/60 p-3 text-xs space-y-1">
            <p className="font-extrabold text-[#FAF6EC] truncate">{user.name}</p>
            <p className="text-[11px] text-[#C9D3D8] truncate">{user.email}</p>
            <p className="text-[11px] font-semibold text-[#0D87B3] pt-1">
              Data: {dbSource === "tidb" ? "Server Aktif" : "Mode Lokal"}
            </p>
          </div>

          <nav aria-label="Menu Petugas Dinas PU" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-[8px] text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EC] ${
                    active
                      ? "bg-[#156FB6] text-[#FAF6EC]"
                      : "text-[#C9D3D8] hover:bg-[#0D87B3]/20 hover:text-[#FAF6EC]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-6 border-t border-[#0D87B3]/40">
          <Link
            href="/"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-[8px] border border-[#0D87B3]/60 text-[#C9D3D8] hover:text-[#FAF6EC] hover:border-[#0D87B3] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            Beranda Publik
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-[8px] bg-[#FAF6EC] hover:bg-[#C9D3D8] text-[#000000] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Header Gelap + Bar Navigasi HP/Tablet */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#000000] text-[#FAF6EC] border-b-2 border-[#0D87B3]">
        <div className="px-4 h-14 flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2">
            <img
              src="/logo.webp"
              alt="Logo RoadSense AI"
              width={32}
              height={32}
              className="w-8 h-8 object-contain"
            />
            <div className="leading-tight">
              <span translate="no" className="text-sm font-extrabold text-[#FAF6EC] block">
                RoadSense AI
              </span>
              <span className="text-[10px] font-semibold text-[#0D87B3]">Petugas Dinas PU</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] px-3 py-1.5 rounded-[8px] bg-[#FAF6EC] text-[#000000] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>

        <div className="px-3 pb-2.5 grid grid-cols-3 gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[42px] px-2 py-1.5 rounded-[8px] text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  active ? "bg-[#156FB6] text-[#FAF6EC]" : "border border-[#0D87B3]/50 text-[#C9D3D8]"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Area Kerja Utama (#FAF6EC) */}
      <main id="main-content" className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-6xl mx-auto space-y-5">
          {activeTab === "peta" && (
            <>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#000000]">
                  Peta & Verifikasi Laporan Dinas PU
                </h1>
                <p className="text-xs sm:text-sm text-[#000000]/75 mt-0.5">
                  Tinjau bukti foto, ubah status penanganan, dan simpan catatan lapangan secara
                  real-time.
                </p>
              </div>
              <PriorityMap
                reports={reports}
                dbSource={dbSource}
                readOnly={false}
                onRefresh={loadReports}
                onUpdateStatus={handleUpdateStatus}
              />
            </>
          )}

          {activeTab === "antrean" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#000000]">
                    Antrean Prioritas Perbaikan & Ekspor CSV
                  </h1>
                  <p className="text-xs sm:text-sm text-[#000000]/75 mt-0.5">
                    Diurutkan dari skor tertinggi (Darurat di paling atas) — siap cetak/buka di
                    Microsoft Excel.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={loadReports}
                    className="min-h-[44px] px-3.5 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Segarkan
                  </button>
                  <button
                    type="button"
                    disabled={sortedReports.length === 0}
                    onClick={() => downloadReportsCsv(sortedReports)}
                    className="min-h-[44px] px-4 py-2 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    Unduh CSV Dinas PU (13 Kolom)
                  </button>
                </div>
              </div>

              {sortedReports.length === 0 ? (
                <div className="rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] p-8 text-center space-y-1.5">
                  <p className="text-sm font-extrabold text-[#000000]">
                    Belum ada laporan kerusakan jalan yang masuk.
                  </p>
                  <p className="text-xs text-[#000000]/75">
                    Laporan baru yang dikirim oleh masyarakat akan otomatis muncul di antrean
                    prioritas ini.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                {sortedReports.map((r, idx) => (
                  <div
                    key={r.id}
                    className="rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded-[8px] bg-[#000000] text-[#FAF6EC] tabular-nums">
                          #{idx + 1}
                        </span>
                        <h2 className="text-sm font-extrabold text-[#000000] break-words">
                          {r.nama_jalan}
                        </h2>
                      </div>
                      <p className="text-[11px] font-mono text-[#000000]/65 tabular-nums">
                        GPS: {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)} &bull; D40:{r.d40_lubang}{" "}
                        D20:{r.d20_retak_buaya} D10:{r.d10_retak_melintang} D00:{r.d00_retak_memanjang}
                      </p>
                      {r.catatan && (
                        <p className="text-xs text-[#000000]/80">
                          <strong>Catatan:</strong> {r.catatan}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-extrabold px-2.5 py-1 rounded-[8px] border tabular-nums ${getUrgencyBadgeClass(
                          r.kategori_urgensi
                        )}`}
                      >
                        {r.skor_prioritas}/100 • {r.kategori_urgensi}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-[8px] border ${getStatusBadgeClass(
                          r.status_pu
                        )}`}
                      >
                        {r.status_pu}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 py-1.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        Maps <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "analitik" && (
            <>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#000000]">
                  Analitik Kerusakan & Transparansi Model AI
                </h1>
                <p className="text-xs sm:text-sm text-[#000000]/75 mt-0.5">
                  Ringkasan data laporan aktual, distribusi 4 kelas RDD2022, dan metrik evaluasi
                  model.
                </p>
              </div>
              <AnalyticsPanel reports={reports} dbSource={dbSource} onnxStatus={onnxStatus} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
