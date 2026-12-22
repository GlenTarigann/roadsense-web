"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Shield, UserCheck } from "lucide-react";

type AuthTab = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<"citizen" | "pu" | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const redirectByRole = (role: string) => {
    const target = role === "pu_officer" ? "/pu" : "/warga";
    router.push(target);
    router.refresh();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorText(null);
    try {
      const endpoint = tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        tab === "login"
          ? { email: email.trim(), password }
          : { name: name.trim(), email: email.trim(), password };

      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Gagal memproses autentikasi.");
      }
      redirectByRole(data.user.role);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (kind: "citizen" | "pu") => {
    setDemoLoading(kind);
    setErrorText(null);
    try {
      const creds =
        kind === "citizen"
          ? { email: "warga@roadsense.id", password: "warga123" }
          : { email: "pu@roadsense.id", password: "pu123" };

      const resp = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creds),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Gagal masuk ke akun demo.");
      }
      redirectByRole(data.user.role);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Gagal masuk ke akun demo.");
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6EC] text-[#000000] flex flex-col">
      <header className="border-b border-[#0D87B3]/35 px-4 sm:px-6 h-16 flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#000000] hover:text-[#156FB6] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] rounded-[8px] px-1"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
        <Link href="/" className="flex items-center gap-2">
          <img
            src="/logo.webp"
            alt="Logo RoadSense AI"
            width={32}
            height={32}
            className="w-8 h-8 object-contain"
          />
          <span translate="no" className="text-sm font-extrabold text-[#000000]">
            RoadSense AI
          </span>
        </Link>
      </header>

      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12"
      >
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#000000] tracking-tight">
              {tab === "login" ? "Masuk ke RoadSense AI" : "Daftar Akun Masyarakat"}
            </h1>
            <p className="text-xs sm:text-sm text-[#000000]/75">
              {tab === "login"
                ? "Akses Portal Masyarakat atau Portal Petugas Dinas PU sesuai peran akun Anda."
                : "Buat akun gratis untuk melapor kerusakan jalan dan memantau tindak lanjut Dinas PU."}
            </p>
          </div>

          {/* Kartu Form Masuk / Daftar */}
          <div className="rounded-[8px] border-2 border-[#0D87B3] bg-[#FAF6EC] p-5 sm:p-6 space-y-5">
            <div
              role="tablist"
              aria-label="Pilih mode autentikasi"
              className="grid grid-cols-2 gap-2 p-1 rounded-[8px] border border-[#0D87B3]/50"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "login"}
                onClick={() => {
                  setTab("login");
                  setErrorText(null);
                }}
                className={`min-h-[42px] text-xs sm:text-sm font-semibold rounded-[8px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
                  tab === "login"
                    ? "bg-[#000000] text-[#FAF6EC]"
                    : "bg-transparent text-[#000000] hover:bg-[#0D87B3]/10"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "register"}
                onClick={() => {
                  setTab("register");
                  setErrorText(null);
                }}
                className={`min-h-[42px] text-xs sm:text-sm font-semibold rounded-[8px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6] ${
                  tab === "register"
                    ? "bg-[#000000] text-[#FAF6EC]"
                    : "bg-transparent text-[#000000] hover:bg-[#0D87B3]/10"
                }`}
              >
                Daftar Masyarakat
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "register" && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#000000] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso…"
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#000000] mb-1">
                  Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com…"
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#000000] mb-1"
                >
                  Kata Sandi
                </label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter…"
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[8px] border border-[#0D87B3] bg-[#FAF6EC] text-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156FB6]"
                />
              </div>

              {errorText && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs font-semibold text-red-900 bg-red-50 border border-red-400 rounded-[8px] px-3 py-2.5"
                >
                  {errorText}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || demoLoading !== null}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {loading
                  ? "Memproses…"
                  : tab === "login"
                    ? "Masuk Sekarang"
                    : "Daftar & Masuk"}
              </button>
            </form>
          </div>

          {/* Masuk Cepat Akun Demo */}
          <div className="rounded-[8px] border border-[#000000] bg-[#000000] text-[#FAF6EC] p-5 space-y-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#FAF6EC]">Masuk Cepat Akun Demo</h2>
              <p className="text-xs text-[#C9D3D8] mt-0.5">
                Khusus uji coba & demonstrasi cepat tanpa perlu mengetik ulang kredensial.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading || demoLoading !== null}
                onClick={() => handleDemoLogin("citizen")}
                className="min-h-[48px] px-3.5 py-2.5 rounded-[8px] bg-[#156FB6] hover:bg-[#0D87B3] text-[#FAF6EC] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EC]"
              >
                {demoLoading === "citizen" ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                Masuk Demo Masyarakat
              </button>

              <button
                type="button"
                disabled={loading || demoLoading !== null}
                onClick={() => handleDemoLogin("pu")}
                className="min-h-[48px] px-3.5 py-2.5 rounded-[8px] border border-[#0D87B3] bg-[#000000] hover:bg-[#0D87B3] text-[#FAF6EC] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EC]"
              >
                {demoLoading === "pu" ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                Masuk Demo Petugas Dinas PU
              </button>
            </div>

            <p className="text-[11px] text-[#C9D3D8] leading-relaxed">
              Akun demo aktif: <code>warga@roadsense.id</code> (Masyarakat) &bull;{" "}
              <code>pu@roadsense.id</code> (Petugas Dinas PU).
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
