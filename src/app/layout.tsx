import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "RoadSense AI — Deteksi Kerusakan Jalan & Prioritas Perbaikan Dinas PU",
  description:
    "Platform deteksi kerusakan jalan berbasis Edge AI (YOLOv8n ONNX) di browser dan peta prioritas perbaikan Dinas PU.",
  icons: {
    icon: "/logo.webp",
    shortcut: "/logo.webp",
    apple: "/logo.webp",
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF6EC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
      </head>
      <body className="antialiased min-h-screen bg-[#FAF6EC] text-[#000000]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-[8px] focus:bg-[#156FB6] focus:text-[#FAF6EC] focus:text-xs focus:font-semibold"
        >
          Langsung ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
