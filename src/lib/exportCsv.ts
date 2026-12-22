import { RoadReport } from "./types";

function escapeCsv(val: string | number | undefined): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Ekspor seluruh daftar prioritas jalan ke file CSV siap buka di Microsoft Excel
 * untuk petugas Bidang Bina Marga / URC Dinas PU.
 */
export function downloadReportsCsv(reports: RoadReport[]) {
  const headers = [
    "id",
    "tanggal",
    "nama_jalan",
    "latitude",
    "longitude",
    "d40_lubang",
    "d20_retak_buaya",
    "d10_retak_melintang",
    "d00_retak_memanjang",
    "skor_prioritas",
    "kategori_urgensi",
    "status_pu",
    "link_google_maps",
  ];

  const sorted = [...reports].sort((a, b) => b.skor_prioritas - a.skor_prioritas);

  const lines = [
    headers.join(","),
    ...sorted.map((r) => {
      const gmaps = `https://www.google.com/maps?q=${r.latitude},${r.longitude}`;
      return [
        escapeCsv(r.id),
        escapeCsv(new Date(r.created_at).toLocaleString("id-ID")),
        escapeCsv(r.nama_jalan),
        escapeCsv(r.latitude),
        escapeCsv(r.longitude),
        escapeCsv(r.d40_lubang),
        escapeCsv(r.d20_retak_buaya),
        escapeCsv(r.d10_retak_melintang),
        escapeCsv(r.d00_retak_memanjang),
        escapeCsv(r.skor_prioritas),
        escapeCsv(r.kategori_urgensi),
        escapeCsv(r.status_pu),
        escapeCsv(gmaps),
      ].join(",");
    }),
  ];

  // Tambahkan BOM UTF-8 agar Microsoft Excel Indonesia langsung membaca karakter dengan rapi
  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `Laporan_Prioritas_Jalan_RoadSenseAI_${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
