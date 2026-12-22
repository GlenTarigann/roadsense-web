"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Cpu, MapPin, Menu, ShieldCheck, Users, X } from "lucide-react";
import LandingDemoScanner from "@/components/LandingDemoScanner";
import { TEAM_MEMBERS } from "@/lib/modelMetrics";
import { checkOnnxModelStatus } from "@/lib/yoloOnnx";
import type { SessionUser } from "@/lib/types";

export default function LandingPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [onnxStatus, setOnnxStatus] = useState<"ready" | "missing" | "checking">("checking");
  const [dbStatus, setDbStatus] = useState<{
    source: "tidb" | "fallback";
    totalReports: number | null;
  }>({ source: "fallback", totalReports: null });

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));

    checkOnnxModelStatus().then(setOnnxStatus);

    fetch("/api/reports", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setDbStatus({
          source: d.source === "tidb" ? "tidb" : "fallback",
          totalReports: Array.isArray(d.reports) ? d.reports.length : null,
        });
      })
      .catch(() => {});
  }, []);

  const dashboardHref = user?.role === "pu_officer" ? "/pu" : "/warga";
  const heroPrimaryHref = user?.role === "citizen" ? "/warga" : "#demo";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EC] text-[#000000]">
      {/* 1. Header Sticky */}
      <header className="sticky top-0 z-30 bg-[#FAF6EC] border-b border-[#0D87B3]/35">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="#beranda"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px]"
          >
            <img
              src="/logo.webp"
              alt="Logo RoadSense AI"
              width={40}
              height={40}
              className="w-10 h-10 object-contain"
            />
            <span translate="no" className="text-base sm:text-lg font-extrabold text-[#000000] tracking-tight">
              RoadSense AI
            </span>
          </Link>

          {/* Navigasi Desktop */}
          <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-6">
            <a
              href="#beranda"
              className="text-sm font-semibold text-[#000000] hover:text-[#156FB6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px] px-1 py-1"
            >
              Beranda
            </a>
            <a
              href="#fitur"
              className="text-sm font-semibold text-[#000000] hover:text-[#156FB6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px] px-1 py-1"
            >
              Fitur
            </a>
            <a
              href="#tentang"
              className="text-sm font-semibold text-[#000000] hover:text-[#156FB6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px] px-1 py-1"
            >
              Tentang
            </a>
            {user ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
              >
                Buka Dasbor
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-[8px] bg-[#000000] hover:bg-[#156FB6] text-[#FAF6EC] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
              >
                Masuk
              </Link>
            )}
          </nav>

          {/* Tombol Menu HP */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[8px] border border-[#0D87B3] text-[#000000] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi Seluler"
            className="md:hidden border-t border-[#0D87B3]/35 bg-[#FAF6EC] px-4 py-4 space-y-2"
          >
            <a
              href="#beranda"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center min-h-[44px] px-3 rounded-[8px] text-sm font-semibold text-[#000000] hover:bg-[#0D87B3]/10"
            >
              Beranda
            </a>
            <a
              href="#fitur"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center min-h-[44px] px-3 rounded-[8px] text-sm font-semibold text-[#000000] hover:bg-[#0D87B3]/10"
            >
              Fitur
            </a>
            <a
              href="#tentang"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center min-h-[44px] px-3 rounded-[8px] text-sm font-semibold text-[#000000] hover:bg-[#0D87B3]/10"
            >
              Tentang
            </a>
            <div className="pt-2">
              {user ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#156FB6] text-[#FAF6EC] text-sm font-semibold"
                >
                  Buka Dasbor
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#000000] text-[#FAF6EC] text-sm font-semibold"
                >
                  Masuk
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {/* 2. Hero (#beranda) */}
        <section id="beranda" className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5 order-2 lg:order-1 rs-fade-up">
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#000000] leading-[1.12] tracking-tight text-balance">
                Kenali kondisi jalan sebelum makin rusak
              </h1>
              <p className="text-base sm:text-lg text-[#000000]/80 leading-relaxed max-w-xl">
                Potret jalan dari HP untuk mendeteksi retak dan lubang langsung di browser, lalu
                bantu Dinas PU memprioritaskan perbaikan berbasis skor dan GPS.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                {heroPrimaryHref.startsWith("/") ? (
                  <Link
                    href={heroPrimaryHref}
                    className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] hover:-translate-y-0.5 text-[#FAF6EC] text-sm sm:text-base font-semibold transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
                  >
                    Unggah foto jalan
                  </Link>
                ) : (
                  <a
                    href={heroPrimaryHref}
                    className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] hover:-translate-y-0.5 text-[#FAF6EC] text-sm sm:text-base font-semibold transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
                  >
                    Unggah foto jalan
                  </a>
                )}
                <a
                  href="#fitur"
                  className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-[8px] bg-transparent border-2 border-[#0D87B3] hover:bg-[#0D87B3]/10 text-[#000000] text-sm sm:text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                >
                  Lihat cara kerja
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center order-1 lg:order-2 rs-fade-up rs-delay-1">
              <img
                src="/logo.webp"
                alt="RoadSense AI"
                width={320}
                height={320}
                className="w-44 h-44 sm:w-64 sm:h-64 lg:w-80 lg:h-80 object-contain rs-float"
              />
            </div>
          </div>
        </section>

        {/* 3. Bagian Fitur (#fitur — Latar Hitam, Garis Atas 4px Ocean Blue) */}
        <section
          id="fitur"
          className="bg-[#000000] border-t-4 border-[#0D87B3] py-14 sm:py-16 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#FAF6EC] tracking-tight">
                Cara kerja RoadSense AI
              </h2>
              <p className="text-sm sm:text-base text-[#C9D3D8] mt-2">
                Tiga langkah ringkas dari foto warga hingga prioritas perbaikan Dinas PU.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-[8px] border border-[#0D87B3] p-6 space-y-3 transition-transform hover:-translate-y-1 rs-fade-up">
                <Camera className="w-6 h-6 text-[#0D87B3]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#FAF6EC]">Unggah foto jalan</h3>
                <p className="text-sm text-[#C9D3D8] leading-relaxed">
                  Ambil foto dari HP atau galeri. Koordinat GPS EXIF terbaca otomatis bila aktif.
                </p>
              </div>

              <div className="rounded-[8px] border border-[#0D87B3] p-6 space-y-3 transition-transform hover:-translate-y-1 rs-fade-up rs-delay-1">
                <Cpu className="w-6 h-6 text-[#0D87B3]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#FAF6EC]">AI mengenali kerusakan</h3>
                <p className="text-sm text-[#C9D3D8] leading-relaxed">
                  YOLOv8n berjalan langsung di browser untuk menandai retak dan lubang beserta skor
                  prioritasnya.
                </p>
              </div>

              <div className="rounded-[8px] border border-[#0D87B3] p-6 space-y-3 transition-transform hover:-translate-y-1 rs-fade-up rs-delay-2">
                <MapPin className="w-6 h-6 text-[#0D87B3]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#FAF6EC]">Pantau lokasinya</h3>
                <p className="text-sm text-[#C9D3D8] leading-relaxed">
                  Titik GPS tercatat agar dapat diverifikasi dan dipantau perbaikannya oleh Dinas
                  PU.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Bagian Demo 1 Kali (#demo) */}
        <section
          id="demo"
          className="bg-[#FAF6EC] border-t border-[#0D87B3] py-14 sm:py-16 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#000000] tracking-tight">
                Coba deteksi AI sekarang (Demo 1 kali)
              </h2>
              <p className="text-sm sm:text-base text-[#000000]/80 mt-2">
                Uji deteksi kerusakan jalan langsung di browser tanpa masuk. Untuk melapor ke peta
                dan memantau tindak lanjut Dinas PU, silakan masuk terlebih dahulu.
              </p>
            </div>

            <LandingDemoScanner user={user} />
          </div>
        </section>

        {/* 5. Bagian Tentang (#tentang) */}
        <section
          id="tentang"
          className="bg-[#FAF6EC] border-t border-[#0D87B3] py-14 sm:py-16 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#000000] tracking-tight">
                Dua peran, satu alur perbaikan jalan
              </h2>
              <p className="text-sm sm:text-base text-[#000000]/80 mt-2">
                RoadSense AI memisahkan ruang kerja Masyarakat Umum dan Petugas Dinas PU agar
                pelaporan mudah dilakukan warga dan verifikasi tetap terstruktur.
              </p>
            </div>

            {/* Perbandingan 2 Peran */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-[8px] border border-[#0D87B3] p-6 space-y-3">
                <h3 className="text-lg font-extrabold text-[#000000]">Portal Masyarakat Umum</h3>
                <ul className="text-sm text-[#000000]/85 space-y-2 list-disc pl-5">
                  <li>Pindai foto jalan tanpa batas dengan AI langsung di browser HP.</li>
                  <li>Kirim lokasi GPS otomatis (EXIF, GPS perangkat, atau pilih titik peta).</li>
                  <li>Pantau status perbaikan dan baca catatan tindak lanjut Petugas Dinas PU.</li>
                  <li>Lihat peta sebaran kerusakan sekitar sebagai panduan kewaspadaan berkendara.</li>
                </ul>
              </div>

              <div className="rounded-[8px] border border-[#000000] bg-[#000000] text-[#FAF6EC] p-6 space-y-3">
                <h3 className="text-lg font-extrabold text-[#FAF6EC]">Portal Petugas Dinas PU</h3>
                <ul className="text-sm text-[#C9D3D8] space-y-2 list-disc pl-5">
                  <li>Peta prioritas lengkap dengan filter urgensi dan filter status penanganan.</li>
                  <li>Verifikasi Human-in-the-Loop: ubah status dan simpan catatan lapangan ke sistem.</li>
                  <li>Antrean prioritas terurut dari skor tertinggi (Darurat di atas) + navigasi Maps.</li>
                  <li>Ekspor CSV 13 kolom siap buka di Excel untuk tim Bina Marga / URC.</li>
                </ul>
              </div>
            </div>

            {/* Responsible AI & Status Live Sistem */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-[8px] border border-[#0D87B3] p-6 space-y-2.5">
                <h3 className="text-base font-extrabold text-[#000000] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#156FB6]" aria-hidden="true" />
                  Prinsip Responsible AI & Privasi
                </h3>
                <p className="text-sm text-[#000000]/85 leading-relaxed">
                  Inferensi AI berjalan di browser perangkat pengguna (Edge AI) sehingga foto asli
                  tidak perlu dikirim penuh ke server. Hasil AI bersifat pendukung keputusan awal
                  (<em>Human-in-the-Loop</em>); keputusan perbaikan lapangan tetap berada di Petugas
                  Dinas PU.
                </p>
              </div>

              <div className="lg:col-span-5 rounded-[8px] border border-[#0D87B3] p-6 space-y-2.5">
                <h3 className="text-base font-extrabold text-[#000000]">Status Sistem Saat Ini</h3>
                <div className="space-y-2 text-xs font-semibold tabular-nums">
                  <div className="flex items-center justify-between border-b border-[#0D87B3]/25 pb-2">
                    <span className="text-[#000000]/75">Model Edge AI</span>
                    <span className="text-[#000000]">
                      {onnxStatus === "ready"
                        ? "YOLOv8n ONNX Aktif"
                        : onnxStatus === "checking"
                          ? "Memeriksa…"
                          : "Mode Simulasi UI"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-[#0D87B3]/25 pb-2">
                    <span className="text-[#000000]/75">Penyimpanan Data</span>
                    <span className="text-[#000000]">
                      {dbStatus.source === "tidb" ? "Server Aktif" : "Mode Lokal"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#000000]/75">Laporan Tercatat di Database</span>
                    <span className="text-[#156FB6] font-extrabold">
                      {dbStatus.totalReports !== null ? `${dbStatus.totalReports} titik` : "Memuat…"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Kredit Tim */}
            <div className="space-y-3">
              <h3 className="text-base font-extrabold text-[#000000] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#156FB6]" aria-hidden="true" />
                Tim Pengembang RoadSense AI
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {TEAM_MEMBERS.map((m) => (
                  <div key={m.nim} className="rounded-[8px] border border-[#0D87B3]/50 p-4 text-xs">
                    <p className="font-extrabold text-[#000000]">{m.name}</p>
                    <p className="font-mono text-[11px] text-[#000000]/65 mt-0.5">NIM: {m.nim}</p>
                    <p className="text-[11px] text-[#000000]/80 mt-1">{m.campus}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Ringkas */}
      <footer className="bg-[#000000] text-[#C9D3D8] border-t-4 border-[#0D87B3] py-6 px-4 sm:px-6 text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img
              src="/logo.webp"
              alt=""
              width={24}
              height={24}
              className="w-6 h-6 object-contain"
            />
            <span translate="no" className="font-extrabold text-[#FAF6EC]">
              RoadSense AI
            </span>
          </div>
          <p className="text-center sm:text-right">
            Final Project Bootcamp Intel AI for Future Workforce 2026 • Telkom University & UK
            Maranatha
          </p>
        </div>
      </footer>
    </div>
  );
}
