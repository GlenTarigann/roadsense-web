"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import exifr from "exifr";
import {
  Camera,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { CLASS_META, computePriorityScore } from "@/lib/scoring";
import {
  createCompressedThumbnail,
  drawDetectionsOnCanvas,
  filterOutcomeByThreshold,
  InferenceOutcome,
  InferenceStage,
  runRoadDamageDetection,
} from "@/lib/yoloOnnx";
import type { RoadReport } from "@/lib/types";

const MiniPinMap = dynamic(() => import("./MiniPinMap"), {
  ssr: false,
  loading: () => (
    <div className="h-44 w-full rounded-[8px] border border-[#0D87B3]/50 bg-[#FAF6EC] flex items-center justify-center text-xs text-[#000000]/70">
      Memuat peta pilih titik…
    </div>
  ),
});

const SAMPLE_IMAGES = [
  {
    title: "Lubang Parah (Darurat)",
    path: "/samples/sampel_lubang_darurat.jpg",
    lat: -6.97305,
    lng: 107.63038,
  },
  {
    title: "Retak Buaya & Melintang",
    path: "/samples/sampel_retak_buaya.jpg",
    lat: -6.97524,
    lng: 107.63312,
  },
  {
    title: "Jalan Mulus (Kontrol)",
    path: "/samples/sampel_jalan_mulus.jpg",
    lat: -6.94792,
    lng: 107.64162,
  },
];

interface RoadScannerProps {
  onReportSubmitted: (report: RoadReport, source: "tidb" | "fallback") => void;
  onGoToMyReports?: () => void;
}

export default function RoadScanner({
  onReportSubmitted,
  onGoToMyReports,
}: RoadScannerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const fileHintRef = useRef<string>("");
  const requestIdRef = useRef<number>(0);
  const baseOutcomeRef = useRef<InferenceOutcome | null>(null);
  const confRef = useRef<number>(0.4);

  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [confThreshold, setConfThreshold] = useState(0.4);
  const [detecting, setDetecting] = useState(false);
  const [inferStage, setInferStage] = useState<InferenceStage>("running-inference");
  const [outcome, setOutcome] = useState<InferenceOutcome | null>(null);

  // 3-Layer Location State (Default: Telkom University Bandung)
  const [detectedAddress, setDetectedAddress] = useState("Lokasi (-6.97305, 107.63038)");
  const [geocoding, setGeocoding] = useState(false);
  const [extraAddress, setExtraAddress] = useState("");
  const [lat, setLat] = useState(-6.97305);
  const [lng, setLng] = useState(107.63038);
  const [latInput, setLatInput] = useState("-6.97305");
  const [lngInput, setLngInput] = useState("107.63038");
  const [locationSource, setLocationSource] = useState<string>(
    "Default (klik peta / GPS untuk mengubah)"
  );
  const [notes, setNotes] = useState("");
  const [locating, setLocating] = useState(false);

  // Reverse geocoding otomatis via /api/geocode saat koordinat berubah (debounce 400ms)
  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setGeocoding(true);
      try {
        const resp = await fetch(
          `/api/geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (resp.ok) {
          const data = (await resp.json()) as { label?: string };
          if (data.label) {
            setDetectedAddress(data.label);
            return;
          }
        }
        setDetectedAddress(`Lokasi (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setDetectedAddress(`Lokasi (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
        }
      } finally {
        if (!controller.signal.aborted) setGeocoding(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [lat, lng]);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const syncCoords = (nextLat: number, nextLng: number) => {
    setLat(nextLat);
    setLng(nextLng);
    setLatInput(String(nextLat));
    setLngInput(String(nextLng));
  };

  const runInference = async (img: HTMLImageElement, hint: string) => {
    const reqId = ++requestIdRef.current;
    setDetecting(true);
    setSubmitFeedback(null);
    try {
      const res = await runRoadDamageDetection(img, confRef.current, hint, (stage) => {
        if (reqId === requestIdRef.current) setInferStage(stage);
      });
      if (reqId !== requestIdRef.current) return;
      baseOutcomeRef.current = res;
      const filtered = filterOutcomeByThreshold(res, confRef.current);
      setOutcome(filtered);
      if (canvasRef.current) {
        drawDetectionsOnCanvas(canvasRef.current, img, filtered.boxes);
      }
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error(err);
      setSubmitFeedback({
        type: "error",
        text: "Gagal memuat atau menjalankan model AI pada foto ini. Coba ulangi atau gunakan foto JPG/PNG lain.",
      });
    } finally {
      if (reqId === requestIdRef.current) setDetecting(false);
    }
  };

  // Filter instan saat slider Confidence digeser (tanpa memanggil session.run ulang)
  useEffect(() => {
    confRef.current = confThreshold;
    if (baseOutcomeRef.current && loadedImageRef.current) {
      const filtered = filterOutcomeByThreshold(baseOutcomeRef.current, confThreshold);
      setOutcome(filtered);
      if (canvasRef.current) {
        drawDetectionsOnCanvas(canvasRef.current, loadedImageRef.current, filtered.boxes);
      }
    }
  }, [confThreshold]);

  const handleFileUpload = async (file: File, options?: { fromCamera?: boolean }) => {
    fileHintRef.current = file.name;
    setSubmitted(false);
    setSubmitFeedback(null);

    let gotExifGps = false;
    try {
      const gps = await exifr.gps(file);
      if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
        syncCoords(Number(gps.latitude.toFixed(6)), Number(gps.longitude.toFixed(6)));
        setLocationSource("Otomatis dari Metadata GPS EXIF Foto");
        gotExifGps = true;
      }
    } catch {
      gotExifGps = false;
    }

    if (!gotExifGps) {
      if (options?.fromCamera && typeof navigator !== "undefined" && navigator.geolocation) {
        handleUseCurrentGps();
      } else {
        setLocationSource("EXIF GPS tidak ditemukan — gunakan GPS HP atau klik peta");
      }
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      setPreviewLoaded(true);
      runInference(img, file.name);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setSubmitFeedback({
        type: "error",
        text: "File gambar tidak dapat dibaca. Gunakan foto berformat JPG, PNG, atau WebP.",
      });
    };
    img.src = url;
  };

  const handleLoadSample = (sample: (typeof SAMPLE_IMAGES)[number]) => {
    fileHintRef.current = sample.path;
    syncCoords(sample.lat, sample.lng);
    setLocationSource("Koordinat Sampel Uji Lokal");
    setSubmitted(false);
    setSubmitFeedback(null);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedImageRef.current = img;
      setPreviewLoaded(true);
      runInference(img, sample.path);
    };
    img.onerror = () => {
      setSubmitFeedback({
        type: "error",
        text: "Gagal memuat gambar sampel. Pastikan file tersedia di folder public/samples/.",
      });
    };
    img.src = sample.path;
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setLocationSource("Browser tidak mendukung GPS. Pilih titik langsung di peta.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        syncCoords(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
        setLocationSource("Otomatis dari Lokasi Perangkat Saat Ini");
        setLocating(false);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocationSource("Izin lokasi ditolak — aktifkan izin browser atau pilih titik di peta.");
        } else if (err.code === err.TIMEOUT) {
          setLocationSource("Pencarian GPS habis waktu — coba lagi atau pilih titik di peta.");
        } else {
          setLocationSource("Sinyal GPS tidak tersedia — pilih titik langsung di peta.");
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const scored = outcome
    ? computePriorityScore(outcome.counts, {
        boxes: outcome.boxes,
        imageWidth: outcome.imageWidth,
        imageHeight: outcome.imageHeight,
      })
    : null;

  const handleSubmitReport = async () => {
    if (!outcome || !scored || submittingRef.current || submitted) return;
    const parsedLat = Number(latInput);
    const parsedLng = Number(lngInput);
    if (
      latInput.trim() === "" ||
      lngInput.trim() === "" ||
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setSubmitFeedback({
        type: "error",
        text: "Koordinat GPS belum valid. Isi Latitude (-90..90) & Longitude (-180..180) atau klik peta mini.",
      });
      return;
    }
    const baseRoad =
      detectedAddress.trim() || `Lokasi (${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)})`;
    const combinedRoadName = extraAddress.trim()
      ? `${baseRoad} — ${extraAddress.trim()}`
      : baseRoad;

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitFeedback(null);
    try {
      const thumbnail_url = canvasRef.current
        ? createCompressedThumbnail(canvasRef.current)
        : undefined;

      const resp = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_jalan: combinedRoadName,
          latitude: parsedLat,
          longitude: parsedLng,
          d40_lubang: outcome.counts.D40,
          d20_retak_buaya: outcome.counts.D20,
          d10_retak_melintang: outcome.counts.D10,
          d00_retak_memanjang: outcome.counts.D00,
          max_d40_area_ratio: scored.maxD40AreaRatio,
          total_damage_area_ratio: scored.totalDamageAreaRatio,
          avg_confidence: outcome.avgConfidence,
          inference_ms: outcome.inferenceMs,
          catatan: notes.trim() || undefined,
          thumbnail_url,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Gagal menyimpan laporan.");

      onReportSubmitted(data.report, data.source);
      setSubmitted(true);
      setSubmitFeedback({
        type: "success",
        text:
          data.source === "tidb"
            ? "Laporan berhasil dikirim dan masuk antrean verifikasi Dinas PU. Unggah foto baru jika ingin melapor titik lain."
            : "Laporan tersimpan di mode lokal browser. Unggah foto baru jika ingin melapor titik lain.",
      });
      setExtraAddress("");
      setNotes("");
    } catch (err) {
      setSubmitFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan.",
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Kolom Kiri: Upload, Foto Sampel, & Canvas Deteksi */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#000000] flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#156FB6]" aria-hidden="true" />
                Pemindai Kerusakan Jalan (Edge AI di Browser)
              </h2>
              <p className="text-xs text-[#000000]/70 mt-0.5">
                Foto diproses langsung di perangkat Anda menggunakan YOLOv8n ONNX.
              </p>
            </div>
            {outcome && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-[8px] bg-[#000000] text-[#FAF6EC] tabular-nums">
                {outcome.mode === "onnx"
                  ? `YOLOv8n ONNX • ${outcome.inferenceMs} ms`
                  : `Mode Simulasi UI • ${outcome.inferenceMs} ms`}
              </span>
            )}
          </div>

          {/* Area Ambil Foto Langsung (Kamera HP) & Pilih dari Galeri */}
          <div className="rounded-[8px] border-2 border-dashed border-[#0D87B3] bg-[#FAF6EC] p-4 mb-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label
                htmlFor="road-photo-camera"
                className="min-h-[48px] px-4 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#000000]"
              >
                <input
                  id="road-photo-camera"
                  name="road_photo_camera"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, { fromCamera: true });
                    e.target.value = "";
                  }}
                />
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                Ambil Foto (Kamera)
              </label>

              <label
                htmlFor="road-photo-upload"
                className="min-h-[48px] px-4 py-2.5 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] hover:border-[#000000] text-[#000000] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#156FB6]"
              >
                <input
                  id="road-photo-upload"
                  name="road_photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                    e.target.value = "";
                  }}
                />
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                Pilih dari Galeri
              </label>
            </div>
            <p className="text-xs text-[#000000]/70 text-center">
              Kamera belakang HP langsung aktif &amp; GPS otomatis terbaca • Hindari memotret wajah &amp; plat nomor
            </p>
          </div>

          {/* Tombol 1-Klik Foto Sampel */}
          <div className="mb-4">
            <p className="text-xs font-semibold text-[#000000] mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0D87B3]" aria-hidden="true" />
              Atau uji cepat dengan Foto Sampel:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SAMPLE_IMAGES.map((s) => (
                <button
                  key={s.path}
                  type="button"
                  onClick={() => handleLoadSample(s)}
                  className="min-h-[44px] text-xs font-semibold px-3 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] hover:border-[#000000] text-[#000000] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Hasil Deteksi */}
          <div className="relative rounded-[8px] overflow-hidden bg-[#000000] border border-[#0D87B3] min-h-[240px] flex items-center justify-center">
            <canvas
              ref={canvasRef}
              aria-label="Kanvas hasil deteksi bounding box kerusakan jalan"
              className={`max-w-full max-h-[440px] w-auto h-auto object-contain ${
                previewLoaded ? "block" : "hidden"
              }`}
            />
            {!previewLoaded && (
              <div className="text-center p-8 text-[#C9D3D8]">
                <Camera className="w-10 h-10 mx-auto mb-2 opacity-60" aria-hidden="true" />
                <p className="text-sm">
                  Belum ada foto dipilih. Unggah foto jalan atau klik tombol Foto Sampel di atas.
                </p>
              </div>
            )}
            {detecting && (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 bg-[#000000]/80 flex flex-col items-center justify-center text-[#FAF6EC] gap-2 px-4 text-center"
              >
                <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
                <span className="text-sm font-semibold">
                  {inferStage === "loading-model"
                    ? "Mengunduh & memuat model AI (12,18 MB)…"
                    : "Mendeteksi kerusakan jalan…"}
                </span>
              </div>
            )}
          </div>

          {/* Slider Confidence Threshold */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] px-4 py-3 border border-[#0D87B3]/50">
            <label htmlFor="conf-threshold" className="text-xs text-[#000000]/80 cursor-pointer">
              <span className="font-semibold text-[#000000] tabular-nums">
                Ambang Keyakinan (Confidence): {Math.round(confThreshold * 100)}%
              </span>
              <span className="block text-[11px] text-[#000000]/65">
                Standar proposal ≥ 40% untuk menyaring deteksi ragu-ragu.
              </span>
            </label>
            <input
              id="conf-threshold"
              name="conf_threshold"
              type="range"
              min={0.2}
              max={0.85}
              step={0.05}
              value={confThreshold}
              onChange={(e) => setConfThreshold(Number(e.target.value))}
              className="w-40 accent-[#156FB6] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px]"
            />
          </div>
        </div>

        {/* Notice Responsible AI */}
        <div className="border border-[#0D87B3] rounded-[8px] p-4 flex gap-3 text-xs text-[#000000]">
          <ShieldAlert className="w-5 h-5 text-[#156FB6] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-extrabold">Prinsip Responsible AI & Human-in-the-Loop</p>
            <p className="mt-0.5 leading-relaxed text-[#000000]/80">
              Kamera HP tidak mengukur kedalaman lubang dalam sentimeter dan akurasi dapat menurun
              saat gelap atau tergenang air keruh. Hasil AI menjadi{" "}
              <strong>pendukung keputusan awal</strong> yang tetap diverifikasi Petugas Dinas PU.
            </p>
          </div>
        </div>
      </div>

      {/* Kolom Kanan: Skor Prioritas & Form Lokasi */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5">
          <h3 className="text-sm font-extrabold text-[#000000] mb-3">
            Hasil Analisis & Skor Prioritas (0–100)
          </h3>

          {scored && outcome ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-[8px] p-4 border border-[#0D87B3]/50">
                <div>
                  <p className="text-xs text-[#000000]/70 font-semibold">Skor Keparahan Jalan</p>
                  <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                    <span className="text-4xl font-extrabold" style={{ color: scored.hexColor }}>
                      {scored.score}
                    </span>
                    <span className="text-sm font-semibold text-[#000000]/50">/ 100</span>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block text-xs font-extrabold px-3 py-1 rounded-[8px] border ${scored.badgeClass}`}
                  >
                    {scored.category.toUpperCase()}
                  </span>
                  <p className="text-[11px] text-[#000000]/70 mt-1.5 tabular-nums">
                    Rata-rata Conf: {Math.round(outcome.avgConfidence * 100)}%
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#000000] border border-[#0D87B3]/40 rounded-[8px] p-3 leading-relaxed">
                <strong>Rekomendasi Aksi:</strong> {scored.recommendation}
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                {[3, 2, 1, 0].map((cid) => {
                  const meta = CLASS_META[cid];
                  const cnt = outcome.counts[meta.code];
                  return (
                    <div
                      key={meta.code}
                      className="rounded-[8px] border border-[#0D87B3]/40 p-3 flex items-center justify-between"
                    >
                      <div>
                        <span
                          className="text-[11px] font-extrabold px-1.5 py-0.5 rounded-[4px] text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          {meta.code}
                        </span>
                        <p className="text-xs font-semibold text-[#000000] mt-1">{meta.name}</p>
                        <p className="text-[10px] text-[#000000]/65">Bobot {meta.weight} poin</p>
                      </div>
                      <span className="text-2xl font-extrabold text-[#000000] tabular-nums">
                        {cnt}
                      </span>
                    </div>
                  );
                })}
              </div>

              {outcome.mode === "simulation" && (
                <div className="text-[11px] text-[#000000]/80 border border-[#0D87B3]/40 rounded-[8px] p-2.5 flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#156FB6] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Model <code>public/models/best.onnx</code> belum terpasang — saat ini memakai
                    simulasi UI. Begitu file model ditambahkan, inferensi YOLOv8n aktif otomatis.
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-[#000000]/70 rounded-[8px] p-5 text-center border border-[#0D87B3]/40">
              Unggah foto atau klik salah satu tombol <strong>Foto Sampel</strong> untuk melihat
              deteksi 4 kelas (D00–D40) dan Skor Prioritas otomatis.
            </div>
          )}
        </div>

        {/* Form 3 Lapis Lokasi & Simpan */}
        <div className="bg-[#FAF6EC] rounded-[8px] border border-[#0D87B3] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#000000] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#156FB6]" aria-hidden="true" />
              Catat Lokasi & Kirim ke Dinas PU
            </h3>
            <button
              type="button"
              onClick={handleUseCurrentGps}
              disabled={locating}
              className="min-h-[44px] text-xs font-semibold px-3 py-2 rounded-[8px] border border-[#0D87B3] text-[#000000] hover:bg-[#000000] hover:text-[#FAF6EC] hover:border-[#000000] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              {locating ? "Mencari GPS…" : "Gunakan Lokasi Saya"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#000000]/70">
            <span>
              Sumber: <span className="font-semibold text-[#000000]">{locationSource}</span>
            </span>
            {Number.isFinite(lat) && Number.isFinite(lng) && (
              <a
                href={`https://www.google.com/maps?q=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#156FB6] font-semibold hover:underline inline-flex items-center gap-1"
              >
                Cek Maps <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="rounded-[8px] border border-[#0D87B3]/50 bg-[#0D87B3]/5 p-3">
            <p className="text-[11px] font-semibold text-[#000000]/70">
              Ruas Jalan / Lokasi Terdeteksi (Otomatis dari GPS & Peta)
            </p>
            <p className="text-sm font-extrabold text-[#000000] mt-0.5 break-words">
              {geocoding ? "Mencari nama ruas jalan…" : detectedAddress}
            </p>
          </div>

          <div>
            <label htmlFor="road-extra" className="block text-xs font-semibold text-[#000000] mb-1">
              Alamat / Patokan Tambahan (Opsional)
            </label>
            <input
              id="road-extra"
              name="alamat_tambahan"
              type="text"
              autoComplete="off"
              value={extraAddress}
              onChange={(e) => setExtraAddress(e.target.value)}
              placeholder="Contoh: depan minimarket / dekat gerbang kampus…"
              className="w-full min-h-[44px] text-sm px-3 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="road-lat"
                className="block text-[11px] font-semibold text-[#000000]/80 mb-1"
              >
                Latitude
              </label>
              <input
                id="road-lat"
                name="latitude"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                value={latInput}
                onChange={(e) => {
                  const v = e.target.value;
                  setLatInput(v);
                  const n = Number(v);
                  if (v.trim() !== "" && Number.isFinite(n) && n >= -90 && n <= 90) {
                    setLat(n);
                  }
                }}
                className="w-full min-h-[44px] text-xs px-2.5 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] font-mono tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
              />
            </div>
            <div>
              <label
                htmlFor="road-lng"
                className="block text-[11px] font-semibold text-[#000000]/80 mb-1"
              >
                Longitude
              </label>
              <input
                id="road-lng"
                name="longitude"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                value={lngInput}
                onChange={(e) => {
                  const v = e.target.value;
                  setLngInput(v);
                  const n = Number(v);
                  if (v.trim() !== "" && Number.isFinite(n) && n >= -180 && n <= 180) {
                    setLng(n);
                  }
                }}
                className="w-full min-h-[44px] text-xs px-2.5 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] font-mono tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
              />
            </div>
          </div>

          {/* Lapis 3: Mini Pin-Drop Map */}
          <div>
            <p className="text-[11px] text-[#000000]/70 mb-1">
              Atau klik langsung pada peta mini untuk menggeser titik pin:
            </p>
            <MiniPinMap
              lat={lat}
              lng={lng}
              onChange={(nLat, nLng) => {
                syncCoords(nLat, nLng);
                setLocationSource("Dipilih Manual via Pin-Drop Peta");
              }}
            />
          </div>

          <div>
            <label htmlFor="road-notes" className="block text-xs font-semibold text-[#000000] mb-1">
              Catatan Tambahan (Opsional)
            </label>
            <input
              id="road-notes"
              name="catatan"
              type="text"
              autoComplete="off"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Rawan tergenang saat hujan, jalur motor ramai…"
              className="w-full min-h-[44px] text-xs px-3 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
            />
          </div>

          <button
            type="button"
            onClick={handleSubmitReport}
            disabled={!outcome || submitting || submitted}
            className="w-full min-h-[48px] py-2.5 px-4 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : submitted ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
            {submitting
              ? "Menyimpan ke Database…"
              : submitted
                ? "Laporan Terkirim — Unggah Foto Baru untuk Lapor Lagi"
                : "Kirim Laporan"}
          </button>

          {submitFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-[8px] p-3 text-xs border flex items-start justify-between gap-2 ${
                submitFeedback.type === "success"
                  ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                  : "bg-red-50 border-red-400 text-red-950"
              }`}
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitFeedback.text}</span>
              </div>
              {submitFeedback.type === "success" && onGoToMyReports && (
                <button
                  type="button"
                  onClick={onGoToMyReports}
                  className="shrink-0 underline font-extrabold cursor-pointer rounded-[8px] px-1"
                >
                  Laporan Saya
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
