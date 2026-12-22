"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Loader2, Lock, Upload } from "lucide-react";
import { CLASS_META, computePriorityScore } from "@/lib/scoring";
import {
  drawDetectionsOnCanvas,
  InferenceOutcome,
  InferenceStage,
  runRoadDamageDetection,
} from "@/lib/yoloOnnx";
import type { SessionUser } from "@/lib/types";

const GUEST_DEMO_KEY = "roadsense_guest_demo_used";

const DEMO_SAMPLES = [
  { title: "Sampel Lubang Parah", path: "/samples/sampel_lubang_darurat.jpg" },
  { title: "Sampel Retak Buaya", path: "/samples/sampel_retak_buaya.jpg" },
  { title: "Sampel Jalan Mulus", path: "/samples/sampel_jalan_mulus.jpg" },
];

interface LandingDemoScannerProps {
  user: SessionUser | null;
}

export default function LandingDemoScanner({ user }: LandingDemoScannerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestIdRef = useRef<number>(0);
  const [demoUsed, setDemoUsed] = useState(false);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [inferStage, setInferStage] = useState<InferenceStage>("running-inference");
  const [outcome, setOutcome] = useState<InferenceOutcome | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setDemoUsed(localStorage.getItem(GUEST_DEMO_KEY) === "1");
    }
  }, []);

  const isLocked = !user && demoUsed;

  const runDemo = async (img: HTMLImageElement, hint: string) => {
    const reqId = ++requestIdRef.current;
    setDetecting(true);
    setErrorText(null);
    try {
      const res = await runRoadDamageDetection(img, 0.4, hint, (stage) => {
        if (reqId === requestIdRef.current) setInferStage(stage);
      });
      if (reqId !== requestIdRef.current) return;
      setOutcome(res);
      if (canvasRef.current) {
        drawDetectionsOnCanvas(canvasRef.current, img, res.boxes);
      }
      if (!user && typeof window !== "undefined") {
        localStorage.setItem(GUEST_DEMO_KEY, "1");
        setDemoUsed(true);
      }
    } catch {
      if (reqId !== requestIdRef.current) return;
      setErrorText("Gagal memproses foto. Coba unggah foto berformat JPG atau PNG.");
    } finally {
      if (reqId === requestIdRef.current) setDetecting(false);
    }
  };

  const handleFile = (file: File) => {
    if (isLocked) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPreviewLoaded(true);
      runDemo(img, file.name);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setErrorText("File gambar tidak dapat dibaca. Gunakan format JPG, PNG, atau WebP.");
    };
    img.src = url;
  };

  const handleSample = (path: string) => {
    if (isLocked) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setPreviewLoaded(true);
      runDemo(img, path);
    };
    img.onerror = () => {
      setErrorText("Gagal memuat foto sampel.");
    };
    img.src = path;
  };

  const scored = outcome
    ? computePriorityScore(outcome.counts, {
        boxes: outcome.boxes,
        imageWidth: outcome.imageWidth,
        imageHeight: outcome.imageHeight,
      })
    : null;
  const dashboardHref = user?.role === "pu_officer" ? "/pu" : "/warga";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Kiri: Kontrol Demo & Kanvas */}
      <div className="lg:col-span-7 space-y-4">
        {isLocked ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[8px] border-2 border-[#0D87B3] bg-[#FAF6EC] p-5 space-y-3"
          >
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#156FB6] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#000000] leading-relaxed">
                Batas demo 1 kali sudah digunakan. Masuk untuk melapor tanpa batas, menyimpan titik
                ke peta, dan memantau status perbaikan.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
            >
              Masuk / Daftar
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-[8px] border-2 border-dashed border-[#0D87B3] bg-[#FAF6EC] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label
                  htmlFor="landing-demo-camera"
                  className="min-h-[48px] px-4 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#000000]"
                >
                  <input
                    id="landing-demo-camera"
                    name="demo_photo_camera"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFile(file);
                      e.target.value = "";
                    }}
                  />
                  <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Ambil Foto (Kamera)
                </label>

                <label
                  htmlFor="landing-demo-upload"
                  className="min-h-[48px] px-4 py-2.5 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] hover:border-[#000000] text-[#000000] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#156FB6]"
                >
                  <input
                    id="landing-demo-upload"
                    name="demo_photo"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFile(file);
                      e.target.value = "";
                    }}
                  />
                  <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Pilih dari Galeri
                </label>
              </div>
              <p className="text-xs text-[#000000]/70 text-center">
                Mode demo memindai 1 kali langsung di browser tanpa menyimpan ke database.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#000000] mb-2">
                Atau coba langsung dengan 1 foto sampel:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DEMO_SAMPLES.map((s) => (
                  <button
                    key={s.path}
                    type="button"
                    onClick={() => handleSample(s.path)}
                    disabled={detecting}
                    className="min-h-[44px] px-3 py-2 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] hover:bg-[#000000] hover:text-[#FAF6EC] hover:border-[#000000] text-xs font-semibold text-[#000000] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {errorText && (
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-semibold text-red-800 bg-red-50 border border-red-300 rounded-[8px] px-3.5 py-2.5"
          >
            {errorText}
          </p>
        )}

        {/* Kanvas Hasil Deteksi */}
        <div className="relative rounded-[8px] overflow-hidden bg-[#000000] border border-[#0D87B3] min-h-[240px] flex items-center justify-center">
          <canvas
            ref={canvasRef}
            aria-label="Hasil deteksi kerusakan jalan pada mode demo"
            className={`max-w-full max-h-[420px] w-auto h-auto object-contain ${previewLoaded ? "block" : "hidden"}`}
          />
          {!previewLoaded && (
            <div className="text-center p-8 text-[#C9D3D8]">
              <Camera className="w-9 h-9 mx-auto mb-2 opacity-70" aria-hidden="true" />
              <p className="text-sm">
                Pilih foto jalan atau tombol sampel di atas untuk mencoba deteksi AI.
              </p>
            </div>
          )}
          {detecting && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 bg-[#000000]/80 flex flex-col items-center justify-center text-[#FAF6EC] gap-2 px-4 text-center"
            >
              <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              <span className="text-sm font-semibold">
                {inferStage === "loading-model"
                  ? "Mengunduh & memuat model AI (12,18 MB)…"
                  : "Mendeteksi kerusakan jalan…"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Kolom Kanan: Ringkasan Skor Prioritas Demo */}
      <div className="lg:col-span-5 rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-[#0D87B3]/30 pb-3">
          <h3 className="text-sm font-extrabold text-[#000000]">Hasil Deteksi & Skor Prioritas</h3>
          {outcome && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-[8px] bg-[#000000] text-[#FAF6EC] tabular-nums">
              {outcome.mode === "onnx" ? "YOLOv8n ONNX" : "Simulasi UI"} • {outcome.inferenceMs} ms
            </span>
          )}
        </div>

        {scored && outcome ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-[8px] border border-[#0D87B3]/40 p-4">
              <div>
                <p className="text-xs font-semibold text-[#000000]/70">Skor Prioritas</p>
                <p className="text-4xl font-extrabold tabular-nums mt-0.5" style={{ color: scored.hexColor }}>
                  {scored.score}
                  <span className="text-sm font-semibold text-[#000000]/50"> / 100</span>
                </p>
              </div>
              <div className="text-right">
                <span className={`inline-block text-xs font-extrabold px-3 py-1 rounded-[8px] border ${scored.badgeClass}`}>
                  {scored.category.toUpperCase()}
                </span>
                <p className="text-[11px] text-[#000000]/70 mt-1.5 tabular-nums">
                  Rata-rata keyakinan: {Math.round(outcome.avgConfidence * 100)}%
                </p>
              </div>
            </div>

            <p className="text-xs text-[#000000] leading-relaxed rounded-[8px] border border-[#0D87B3]/30 p-3">
              <strong>Rekomendasi awal:</strong> {scored.recommendation}
            </p>

            <div className="grid grid-cols-2 gap-2.5 tabular-nums">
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
                        className="inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded-[4px] text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.code}
                      </span>
                      <p className="text-xs font-semibold text-[#000000] mt-1">{meta.name}</p>
                    </div>
                    <span className="text-xl font-extrabold text-[#000000]">{cnt}</span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#0D87B3]/30">
              {user ? (
                <Link
                  href={dashboardHref}
                  className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
                >
                  Lanjut Lapor di Dasbor
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
                >
                  Masuk untuk Simpan ke Peta Dinas PU
                </Link>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#000000]/75 leading-relaxed py-6 text-center">
            Belum ada hasil deteksi. Unggah 1 foto jalan atau klik salah satu sampel untuk melihat
            kotak deteksi 4 kelas (D00–D40) dan skor prioritas otomatis.
          </p>
        )}
      </div>
    </div>
  );
}
