"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  CheckCircle,
  Download,
  ExternalLink,
  Filter,
  MapPin,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { downloadReportsCsv } from "@/lib/exportCsv";
import {
  getStatusBadgeClass,
  getUrgencyBadgeClass,
  getUrgencyColor,
} from "@/lib/scoring";
import type { PuStatus, RoadReport, UrgencyCategory } from "@/lib/types";

interface PriorityMapProps {
  reports: RoadReport[];
  dbSource: "tidb" | "fallback";
  readOnly?: boolean;
  onRefresh: () => void;
  onUpdateStatus?: (id: string, status: PuStatus, catatan?: string) => Promise<void>;
}

const FILTER_OPTIONS: ("Semua" | UrgencyCategory)[] = [
  "Semua",
  "Darurat",
  "Tinggi",
  "Sedang",
  "Rendah",
  "Aman",
];

const STATUS_FILTERS: ("Semua" | PuStatus)[] = [
  "Semua",
  "Dilaporkan",
  "Diverifikasi",
  "Selesai Diperbaiki",
];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeImageSrc(src?: string): boolean {
  if (!src) return false;
  return (
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src) ||
    /^\/samples\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(src)
  );
}

export default function PriorityMap({
  reports,
  dbSource,
  readOnly = false,
  onRefresh,
  onUpdateStatus,
}: PriorityMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [urgencyFilter, setUrgencyFilter] = useState<"Semua" | UrgencyCategory>("Semua");
  const [statusFilter, setStatusFilter] = useState<"Semua" | PuStatus>("Semua");
  const [selected, setSelected] = useState<RoadReport | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>("");
  const [saveFeedback, setSaveFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const urgencyCounts = useMemo(() => {
    const counts: Record<UrgencyCategory, number> = {
      Darurat: 0,
      Tinggi: 0,
      Sedang: 0,
      Rendah: 0,
      Aman: 0,
    };
    for (const r of reports) {
      if (counts[r.kategori_urgensi] !== undefined) {
        counts[r.kategori_urgensi] += 1;
      }
    }
    return counts;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const byUrgency =
      urgencyFilter === "Semua"
        ? reports
        : reports.filter((r) => r.kategori_urgensi === urgencyFilter);
    const byStatus =
      readOnly || statusFilter === "Semua"
        ? byUrgency
        : byUrgency.filter((r) => r.status_pu === statusFilter);
    return [...byStatus].sort((a, b) => b.skor_prioritas - a.skor_prioritas);
  }, [reports, urgencyFilter, statusFilter, readOnly]);

  useEffect(() => {
    if (filteredReports.length === 0) {
      setSelected(null);
      return;
    }
    const match = selected ? filteredReports.find((r) => r.id === selected.id) : undefined;
    setSelected(match ?? filteredReports[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredReports]);

  useEffect(() => {
    setNoteDraft(selected?.catatan ?? "");
    setSaveFeedback(null);
  }, [selected?.id]);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [-6.968, 107.632],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    observer?.observe(el);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !layerGroupRef.current) return;
    layerGroupRef.current.clearLayers();

    const bounds: L.LatLngTuple[] = [];

    for (const r of filteredReports) {
      if (!Number.isFinite(r.latitude) || !Number.isFinite(r.longitude)) continue;
      const col = getUrgencyColor(r.kategori_urgensi);
      const radius =
        r.kategori_urgensi === "Darurat" ? 11 : r.kategori_urgensi === "Tinggi" ? 9.5 : 8;

      const marker = L.circleMarker([r.latitude, r.longitude], {
        radius,
        fillColor: col,
        color: "#FFFFFF",
        weight: 2.5,
        fillOpacity: 0.92,
      });

      const gmaps = `https://www.google.com/maps?q=${encodeURIComponent(
        r.latitude
      )},${encodeURIComponent(r.longitude)}`;
      const thumbHtml = isSafeImageSrc(r.thumbnail_url)
        ? `<img src="${escapeHtml(
            r.thumbnail_url!
          )}" alt="Bukti Jalan" width="210" height="110" style="width:100%;max-height:110px;object-fit:cover;border-radius:6px;margin-bottom:6px;" />`
        : "";

      marker.bindPopup(`
        <div style="min-width:210px;font-family:system-ui,sans-serif;">
          ${thumbHtml}
          <div style="font-weight:800;font-size:13px;color:#000000;margin-bottom:3px;">${escapeHtml(
            r.nama_jalan
          )}</div>
          <div style="font-size:12px;margin-bottom:4px;">
            Skor: <strong style="color:${col};">${Number(r.skor_prioritas)}/100 (${escapeHtml(
              r.kategori_urgensi
            )})</strong><br/>
            Status PU: <strong>${escapeHtml(r.status_pu)}</strong>
          </div>
          <div style="font-size:11px;color:#334155;margin-bottom:6px;">
            D40 Lubang: <b>${Number(r.d40_lubang)}</b> | D20 Buaya: <b>${Number(
              r.d20_retak_buaya
            )}</b><br/>
            D10 Melintang: <b>${Number(r.d10_retak_melintang)}</b> | D00 Memanjang: <b>${Number(
              r.d00_retak_memanjang
            )}</b>
          </div>
          <a href="${gmaps}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;background:#156FB6;color:#FAF6EC;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:600;text-decoration:none;">
            Buka di Google Maps ↗
          </a>
        </div>
      `);

      marker.on("click", () => setSelected(r));
      marker.addTo(layerGroupRef.current);
      bounds.push([r.latitude, r.longitude]);
    }

    if (bounds.length > 0) {
      mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }
    mapRef.current.invalidateSize();
  }, [filteredReports]);

  const handleStatusChange = async (id: string, nextStatus: PuStatus, nextNote?: string) => {
    if (readOnly || !onUpdateStatus) return;
    setUpdatingId(id);
    setSaveFeedback(null);
    try {
      const noteToSave = nextNote !== undefined ? nextNote : noteDraft;
      await onUpdateStatus(id, nextStatus, noteToSave);
      if (selected && selected.id === id) {
        setSelected({ ...selected, status_pu: nextStatus, catatan: noteToSave || undefined });
      }
      setSaveFeedback({
        type: "ok",
        text: `Tersimpan (${nextStatus}) ke ${
          dbSource === "tidb" ? "server" : "penyimpanan lokal"
        }`,
      });
    } catch (err) {
      setSaveFeedback({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan verifikasi. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const focusReportOnMap = (r: RoadReport) => {
    setSelected(r);
    if (mapRef.current) {
      mapRef.current.setView([r.latitude, r.longitude], 16, { animate: true });
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar Filter */}
      <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-[#000000] flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5 text-[#156FB6]" aria-hidden="true" /> Urgensi:
            </span>
            {FILTER_OPTIONS.map((opt) => {
              const count = opt === "Semua" ? reports.length : urgencyCounts[opt];
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={urgencyFilter === opt}
                  onClick={() => setUrgencyFilter(opt)}
                  className={`min-h-[40px] text-xs font-semibold px-3 py-1.5 rounded-[8px] border transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
                    urgencyFilter === opt
                      ? "bg-[#000000] text-[#FAF6EC] border-[#000000]"
                      : "bg-[#FAF6EC] text-[#000000] border-[#0D87B3] hover:bg-[#0D87B3]/10"
                  }`}
                >
                  {opt} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="min-h-[44px] text-xs font-semibold px-3.5 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] hover:border-[#000000] text-[#000000] flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Muat Ulang
            </button>
            {!readOnly && (
              <button
                type="button"
                onClick={() => downloadReportsCsv(filteredReports)}
                className="min-h-[44px] text-xs font-semibold px-4 py-2 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Unduh CSV Dinas PU (13 Kolom)
              </button>
            )}
          </div>
        </div>

        {/* Filter Status PU khusus Portal Petugas Dinas PU */}
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#0D87B3]/30">
            <span className="text-xs font-extrabold text-[#000000] mr-1">Status PU:</span>
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] text-xs font-semibold px-3 py-1 rounded-[8px] border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
                  statusFilter === st
                    ? "bg-[#156FB6] text-[#FAF6EC] border-[#156FB6]"
                    : "bg-[#FAF6EC] text-[#000000] border-[#0D87B3]/60 hover:bg-[#0D87B3]/10"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Peta Interaktif + Panel Detail / Verifikasi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-3">
          <div
            ref={mapContainerRef}
            className="h-[340px] sm:h-[440px] w-full rounded-[8px] overflow-hidden z-0 border border-[#0D87B3]/40"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 px-1 text-[11px] text-[#000000]/80">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> Darurat (81–100)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-orange-600 inline-block" /> Tinggi (56–80)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-yellow-600 inline-block" /> Sedang (26–55)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> Rendah / Aman (0–25)
              </span>
            </div>
            <span className="font-semibold tabular-nums">
              Menampilkan {filteredReports.length} dari {reports.length} titik
            </span>
          </div>
        </div>

        {/* Panel Kanan */}
        <div className="lg:col-span-4 bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-1.5 mb-3">
              <Wrench className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
              {readOnly ? "Detail Titik Kerusakan Jalan" : "Panel Verifikasi Petugas Dinas PU"}
            </h3>

            {selected ? (
              <div className="space-y-3">
                {isSafeImageSrc(selected.thumbnail_url) && (
                  <img
                    src={selected.thumbnail_url}
                    alt={`Bukti kerusakan di ${selected.nama_jalan}`}
                    width={360}
                    height={160}
                    loading="lazy"
                    className="w-full h-40 object-cover rounded-[8px] border border-[#0D87B3]/50"
                  />
                )}
                <div>
                  <h4 className="font-extrabold text-[#000000] text-sm break-words">
                    {selected.nama_jalan}
                  </h4>
                  <p className="text-[11px] font-mono text-[#000000]/65 mt-0.5 tabular-nums">
                    GPS: {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                  </p>
                  {selected.reporter_name && (
                    <p className="text-[11px] text-[#000000]/75 mt-0.5">
                      Pelapor: <strong>{selected.reporter_name}</strong>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-extrabold px-2.5 py-1 rounded-[8px] border tabular-nums ${getUrgencyBadgeClass(
                      selected.kategori_urgensi
                    )}`}
                  >
                    Skor {selected.skor_prioritas}/100 • {selected.kategori_urgensi}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-[8px] border ${getStatusBadgeClass(
                      selected.status_pu
                    )}`}
                  >
                    {selected.status_pu}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center p-2.5 rounded-[8px] border border-[#0D87B3]/40 text-xs tabular-nums">
                  <div>
                    <div className="font-extrabold text-red-700">{selected.d40_lubang}</div>
                    <div className="text-[10px] text-[#000000]/70">D40</div>
                  </div>
                  <div>
                    <div className="font-extrabold text-orange-700">{selected.d20_retak_buaya}</div>
                    <div className="text-[10px] text-[#000000]/70">D20</div>
                  </div>
                  <div>
                    <div className="font-extrabold text-amber-700">{selected.d10_retak_melintang}</div>
                    <div className="text-[10px] text-[#000000]/70">D10</div>
                  </div>
                  <div>
                    <div className="font-extrabold text-blue-700">{selected.d00_retak_memanjang}</div>
                    <div className="text-[10px] text-[#000000]/70">D00</div>
                  </div>
                </div>

                {readOnly ? (
                  selected.catatan && (
                    <div className="text-xs text-[#000000] border border-[#0D87B3]/40 rounded-[8px] p-3">
                      <p className="font-extrabold mb-0.5">Catatan / Tindak Lanjut:</p>
                      <p className="text-[#000000]/80">{selected.catatan}</p>
                    </div>
                  )
                ) : (
                  <div className="pt-1 space-y-2.5">
                    <div>
                      <label
                        htmlFor="pu-verification-note"
                        className="block text-[11px] font-semibold text-[#000000] mb-1"
                      >
                        Catatan Petugas Dinas PU / Lapangan:
                      </label>
                      <textarea
                        id="pu-verification-note"
                        name="catatan_pu"
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Tulis catatan verifikasi atau jadwal penanganan URC…"
                        className="w-full text-xs px-2.5 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                      />
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[#000000] mb-1.5">
                        Ubah Status Penanganan (Human-in-the-Loop):
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(["Dilaporkan", "Diverifikasi", "Selesai Diperbaiki"] as PuStatus[]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={updatingId === selected.id}
                              onClick={() => handleStatusChange(selected.id, st, noteDraft)}
                              className={`min-h-[42px] text-[11px] font-semibold py-1.5 px-2 rounded-[8px] border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
                                selected.status_pu === st
                                  ? "bg-[#156FB6] text-[#FAF6EC] border-[#156FB6]"
                                  : "bg-[#FAF6EC] text-[#000000] border-[#0D87B3] hover:bg-[#0D87B3]/10"
                              }`}
                            >
                              {st === "Selesai Diperbaiki" ? "Selesai" : st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={updatingId === selected.id}
                      onClick={() => handleStatusChange(selected.id, selected.status_pu, noteDraft)}
                      className="w-full min-h-[44px] py-2 px-3 rounded-[8px] bg-[#000000] hover:bg-[#156FB6] text-[#FAF6EC] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                    >
                      {updatingId === selected.id ? "Menyimpan…" : "Simpan Catatan & Status"}
                    </button>

                    {saveFeedback && (
                      <p
                        role="status"
                        aria-live="polite"
                        className={`text-[11px] font-semibold rounded-[8px] px-2.5 py-2 border ${
                          saveFeedback.type === "ok"
                            ? "text-emerald-900 bg-emerald-50 border-emerald-400"
                            : "text-red-900 bg-red-50 border-red-400"
                        }`}
                      >
                        {saveFeedback.type === "ok" ? "✓ " : "✕ "}
                        {saveFeedback.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-[#000000]/70 border border-[#0D87B3]/40 rounded-[8px] p-6 text-center">
                <MapPin className="w-7 h-7 mx-auto mb-2 text-[#0D87B3]" aria-hidden="true" />
                Belum ada titik laporan untuk filter ini. Pilih filter <strong>Semua</strong>.
              </div>
            )}
          </div>

          {selected && (
            <a
              href={`https://www.google.com/maps?q=${selected.latitude},${selected.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full min-h-[44px] py-2.5 px-4 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-xs font-semibold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              Buka Titik di Google Maps
            </a>
          )}
        </div>
      </div>

      {/* Tabel Rekap */}
      <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#0D87B3]/40 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#000000]">
            Daftar Titik Kerusakan (Urut Skor Prioritas Tertinggi)
          </h3>
          {!readOnly && (
            <span className="text-xs text-[#000000]/70 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-[#156FB6]" aria-hidden="true" />
              Klik baris untuk verifikasi & fokus peta
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#000000] text-[#FAF6EC]">
                <th className="py-3 px-4 font-semibold">Ruas Jalan & GPS</th>
                <th className="py-3 px-3 font-semibold text-center">D40</th>
                <th className="py-3 px-3 font-semibold text-center">D20</th>
                <th className="py-3 px-3 font-semibold text-center">D10</th>
                <th className="py-3 px-3 font-semibold text-center">D00</th>
                <th className="py-3 px-4 font-semibold text-center">Skor Prioritas</th>
                <th className="py-3 px-4 font-semibold">Status PU</th>
                <th className="py-3 px-4 font-semibold text-right">Maps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0D87B3]/25 tabular-nums">
              {filteredReports.map((r) => (
                <tr
                  key={r.id}
                  tabIndex={0}
                  onClick={() => focusReportOnMap(r)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      focusReportOnMap(r);
                    }
                  }}
                  className={`hover:bg-[#0D87B3]/10 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#156FB6] ${
                    selected?.id === r.id ? "bg-[#0D87B3]/15" : ""
                  }`}
                >
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#000000]">{r.nama_jalan}</div>
                    <div className="text-[11px] text-[#000000]/65 font-mono">
                      {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center font-extrabold text-red-700">{r.d40_lubang}</td>
                  <td className="py-3 px-3 text-center font-extrabold text-orange-700">
                    {r.d20_retak_buaya}
                  </td>
                  <td className="py-3 px-3 text-center font-extrabold text-amber-700">
                    {r.d10_retak_melintang}
                  </td>
                  <td className="py-3 px-3 text-center font-extrabold text-blue-700">
                    {r.d00_retak_memanjang}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-block font-extrabold px-2.5 py-0.5 rounded-[8px] border ${getUrgencyBadgeClass(
                        r.kategori_urgensi
                      )}`}
                    >
                      {r.skor_prioritas} • {r.kategori_urgensi}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block font-semibold px-2 py-0.5 rounded-[8px] border ${getStatusBadgeClass(
                        r.status_pu
                      )}`}
                    >
                      {r.status_pu}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <a
                      href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#156FB6] hover:underline font-semibold inline-flex items-center gap-1"
                    >
                      Maps <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#000000]/60">
                    Belum ada laporan untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
