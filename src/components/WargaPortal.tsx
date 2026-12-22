"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  ClipboardList,
  ExternalLink,
  LogOut,
  Map as MapIcon,
  MessageSquareText,
  RefreshCw,
} from "lucide-react";
import RoadScanner from "@/components/RoadScanner";
import { getStatusBadgeClass, getUrgencyBadgeClass } from "@/lib/scoring";
import type { RoadReport, SessionUser } from "@/lib/types";

const PriorityMap = dynamic(() => import("@/components/PriorityMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] w-full rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] flex items-center justify-center text-sm text-[#000000]/70">
      Memuat Peta Sekitar (OpenStreetMap)…
    </div>
  ),
});

type WargaTab = "lapor" | "saya" | "peta";

interface WargaPortalProps {
  user: SessionUser;
}

export default function WargaPortal({ user }: WargaPortalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<WargaTab>("lapor");
  const [myReports, setMyReports] = useState<RoadReport[]>([]);
  const [allReports, setAllReports] = useState<RoadReport[]>([]);
  const [dbSource, setDbSource] = useState<"tidb" | "fallback">("fallback");
  const [loadingMine, setLoadingMine] = useState(false);

  const loadAllReports = useCallback(async () => {
    try {
      const resp = await fetch("/api/reports", { cache: "no-store" });
      const data = await resp.json();
      setDbSource(data.source === "tidb" ? "tidb" : "fallback");
      if (Array.isArray(data.reports)) {
        setAllReports(data.reports);
      }
    } catch {
      // tetap gunakan data terakhir
    }
  }, []);

  const loadMyReports = useCallback(async () => {
    setLoadingMine(true);
    try {
      const resp = await fetch("/api/reports?mine=1", { cache: "no-store" });
      const data = await resp.json();
      if (resp.ok && Array.isArray(data.reports)) {
        setMyReports(data.reports);
        setDbSource(data.source === "tidb" ? "tidb" : "fallback");
      }
    } finally {
      setLoadingMine(false);
    }
  }, []);

  useEffect(() => {
    loadMyReports();
    loadAllReports();
  }, [loadMyReports, loadAllReports]);

  const handleReportSubmitted = (newReport: RoadReport, source: "tidb" | "fallback") => {
    setDbSource(source);
    if (source === "tidb") {
      loadMyReports();
      loadAllReports();
    } else {
      setMyReports((prev) => [newReport, ...prev]);
      setAllReports((prev) => [newReport, ...prev]);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EC] text-[#000000]">
      {/* Header Ringkas */}
      <header className="sticky top-0 z-30 bg-[#FAF6EC] border-b border-[#0D87B3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px]"
          >
            <img
              src="/logo.webp"
              alt="Logo RoadSense AI"
              width={36}
              height={36}
              className="w-9 h-9 object-contain"
            />
            <div className="leading-tight">
              <span translate="no" className="text-sm sm:text-base font-extrabold text-[#000000] block">
                RoadSense AI
              </span>
              <span className="text-[11px] font-semibold text-[#0D87B3]">Portal Masyarakat</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#000000] max-w-[160px] truncate">
                {user.name}
              </span>
              <span className="px-2 py-0.5 rounded-[8px] border border-[#0D87B3] text-[#156FB6] font-semibold text-[11px]">
                Masyarakat
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[42px] px-3.5 py-2 rounded-[8px] border border-[#000000] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>

        {/* Navigasi Tab Desktop */}
        <div
          role="tablist"
          aria-label="Menu Portal Masyarakat"
          className="hidden md:flex max-w-6xl mx-auto px-6 gap-2 pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "lapor"}
            onClick={() => setActiveTab("lapor")}
            className={`min-h-[44px] px-4 py-2 rounded-[8px] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
              activeTab === "lapor"
                ? "bg-[#156FB6] text-[#FAF6EC]"
                : "text-[#000000] hover:bg-[#0D87B3]/10"
            }`}
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            Lapor Jalan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "saya"}
            onClick={() => {
              setActiveTab("saya");
              loadMyReports();
            }}
            className={`min-h-[44px] px-4 py-2 rounded-[8px] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
              activeTab === "saya"
                ? "bg-[#156FB6] text-[#FAF6EC]"
                : "text-[#000000] hover:bg-[#0D87B3]/10"
            }`}
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            Laporan Saya ({myReports.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "peta"}
            onClick={() => setActiveTab("peta")}
            className={`min-h-[44px] px-4 py-2 rounded-[8px] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
              activeTab === "peta"
                ? "bg-[#156FB6] text-[#FAF6EC]"
                : "text-[#000000] hover:bg-[#0D87B3]/10"
            }`}
          >
            <MapIcon className="w-4 h-4" aria-hidden="true" />
            Peta Sekitar
          </button>
        </div>
      </header>

      {/* Konten Utama (padding bawah ekstra untuk bottom bar di HP) */}
      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-8">
        {activeTab === "lapor" && (
          <RoadScanner
            onReportSubmitted={handleReportSubmitted}
            onGoToMyReports={() => {
              setActiveTab("saya");
              loadMyReports();
            }}
          />
        )}

        {activeTab === "saya" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-[#000000]">Laporan Saya</h1>
                <p className="text-xs text-[#000000]/75 mt-0.5">
                  Pantau status verifikasi dan catatan tindak lanjut dari Petugas Dinas PU.
                </p>
              </div>
              <button
                type="button"
                onClick={loadMyReports}
                disabled={loadingMine}
                className="min-h-[44px] px-4 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                {loadingMine ? "Memuat…" : "Segarkan"}
              </button>
            </div>

            {myReports.length === 0 ? (
              <div className="rounded-[8px] border border-[#0D87B3] p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#000000]">
                  Anda belum mengirim laporan kerusakan jalan.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("lapor")}
                  className="min-h-[44px] px-5 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold cursor-pointer transition-colors"
                >
                  Buat Laporan Pertama
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myReports.map((r) => (
                  <article
                    key={r.id}
                    className="rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] p-4 space-y-3"
                  >
                    <div className="flex gap-3">
                      {r.thumbnail_url && (
                        <img
                          src={r.thumbnail_url}
                          alt={`Foto ${r.nama_jalan}`}
                          width={96}
                          height={80}
                          loading="lazy"
                          className="w-24 h-20 object-cover rounded-[8px] border border-[#0D87B3]/50 shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <h2 className="text-sm font-extrabold text-[#000000] break-words">
                          {r.nama_jalan}
                        </h2>
                        <p className="text-[11px] font-mono text-[#000000]/65 tabular-nums">
                          {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span
                            className={`text-[11px] font-extrabold px-2 py-0.5 rounded-[8px] border tabular-nums ${getUrgencyBadgeClass(
                              r.kategori_urgensi
                            )}`}
                          >
                            Skor {r.skor_prioritas}/100 • {r.kategori_urgensi}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-[8px] border ${getStatusBadgeClass(
                              r.status_pu
                            )}`}
                          >
                            {r.status_pu}
                          </span>
                        </div>
                      </div>
                    </div>

                    {r.catatan && (
                      <div className="rounded-[8px] border border-[#0D87B3]/40 p-3 text-xs flex items-start gap-2">
                        <MessageSquareText
                          className="w-4 h-4 text-[#156FB6] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-extrabold text-[#000000]">Catatan / Tindak Lanjut Dinas PU:</p>
                          <p className="text-[#000000]/80 mt-0.5">{r.catatan}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-[#000000]/70 pt-1 border-t border-[#0D87B3]/25">
                      <span>{new Date(r.created_at).toLocaleString("id-ID")}</span>
                      <a
                        href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#156FB6] font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        Google Maps <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "peta" && (
          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-extrabold text-[#000000]">Peta Kerusakan Jalan Sekitar</h1>
              <p className="text-xs text-[#000000]/75 mt-0.5">
                Mode baca saja untuk kewaspadaan berkendara. Verifikasi status dilakukan oleh
                Petugas Dinas PU.
              </p>
            </div>
            <PriorityMap
              reports={allReports}
              dbSource={dbSource}
              readOnly={true}
              onRefresh={loadAllReports}
            />
          </div>
        )}
      </main>

      {/* Sticky Bottom Navigation Bar Khusus HP */}
      <nav
        aria-label="Navigasi Bawah Masyarakat"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#000000] border-t-2 border-[#0D87B3] grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setActiveTab("lapor")}
          className={`min-h-[58px] py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
            activeTab === "lapor" ? "bg-[#156FB6] text-[#FAF6EC]" : "text-[#C9D3D8]"
          }`}
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          Lapor Jalan
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("saya");
            loadMyReports();
          }}
          className={`min-h-[58px] py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer tabular-nums ${
            activeTab === "saya" ? "bg-[#156FB6] text-[#FAF6EC]" : "text-[#C9D3D8]"
          }`}
        >
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
          Laporan ({myReports.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("peta")}
          className={`min-h-[58px] py-2 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
            activeTab === "peta" ? "bg-[#156FB6] text-[#FAF6EC]" : "text-[#C9D3D8]"
          }`}
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          Peta Sekitar
        </button>
      </nav>
    </div>
  );
}
