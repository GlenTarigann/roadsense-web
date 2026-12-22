import { NextRequest, NextResponse } from "next/server";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { getServerSession } from "@/lib/auth";
import { ensureRoadReportsTable, getTiDbPool, isTiDbConfigured } from "@/lib/db";
import { computePriorityScore } from "@/lib/scoring";
import type { PuStatus, RoadReport } from "@/lib/types";

export const dynamic = "force-dynamic";

interface DbReportRow extends RowDataPacket {
  id: number;
  nama_jalan: string;
  latitude: string | number;
  longitude: string | number;
  d40_lubang: number;
  d20_retak_buaya: number;
  d10_retak_melintang: number;
  d00_retak_memanjang: number;
  skor_prioritas: number;
  kategori_urgensi: string;
  status_pu: string;
  avg_confidence: string | number;
  inference_ms: number;
  catatan: string | null;
  thumbnail_url: string | null;
  reporter_id: string | null;
  reporter_name: string | null;
  created_at: Date | string;
}

function mapRow(row: DbReportRow): RoadReport {
  return {
    id: String(row.id),
    nama_jalan: row.nama_jalan,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    d40_lubang: Number(row.d40_lubang),
    d20_retak_buaya: Number(row.d20_retak_buaya),
    d10_retak_melintang: Number(row.d10_retak_melintang),
    d00_retak_memanjang: Number(row.d00_retak_memanjang),
    skor_prioritas: Number(row.skor_prioritas),
    kategori_urgensi: row.kategori_urgensi as RoadReport["kategori_urgensi"],
    status_pu: row.status_pu as PuStatus,
    avg_confidence: Number(row.avg_confidence),
    inference_ms: Number(row.inference_ms),
    catatan: row.catatan ?? undefined,
    thumbnail_url: row.thumbnail_url ?? undefined,
    reporter_id: row.reporter_id ?? undefined,
    reporter_name: row.reporter_name ?? undefined,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function GET(req: NextRequest) {
  const mine = req.nextUrl.searchParams.get("mine") === "1";

  if (mine) {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu untuk melihat laporan Anda." },
        { status: 401 }
      );
    }

    if (!isTiDbConfigured()) {
      return NextResponse.json({
        source: "fallback",
        message: "Mode lokal — menampilkan laporan milik sesi ini.",
        reports: [],
      });
    }

    try {
      await ensureRoadReportsTable();
      const db = getTiDbPool();
      const [rows] = await db.query<DbReportRow[]>(
        `SELECT * FROM road_reports WHERE reporter_id = ? ORDER BY created_at DESC LIMIT 200`,
        [session.id]
      );
      return NextResponse.json({
        source: "tidb",
        message: "Terhubung ke server database.",
        reports: rows.map(mapRow),
      });
    } catch (err) {
      console.error("TiDB GET mine error:", err);
      return NextResponse.json(
        { error: "Gagal memuat daftar laporan Anda dari database." },
        { status: 500 }
      );
    }
  }

  if (!isTiDbConfigured()) {
    return NextResponse.json({
      source: "fallback",
      message: "Mode lokal — belum ada laporan tersimpan.",
      reports: [],
    });
  }

  try {
    await ensureRoadReportsTable();
    const db = getTiDbPool();
    const [rows] = await db.query<DbReportRow[]>(
      `SELECT * FROM road_reports ORDER BY skor_prioritas DESC, created_at DESC LIMIT 200`
    );

    return NextResponse.json({
      source: "tidb",
      message: "Terhubung ke server database.",
      reports: rows.map(mapRow),
    });
  } catch (err) {
    console.error("Database GET error:", err);
    return NextResponse.json({
      source: "fallback",
      message: "Gagal menghubungi server — menampilkan daftar kosong.",
      reports: [],
    });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mengirim laporan jalan." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const nama_jalan = String(body.nama_jalan || "Ruas Jalan Tanpa Nama").slice(0, 250);
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: "Koordinat GPS di luar rentang valid (-90..90, -180..180)." },
        { status: 400 }
      );
    }

    const d40_lubang = Math.max(0, Math.round(Number(body.d40_lubang || 0)));
    const d20_retak_buaya = Math.max(0, Math.round(Number(body.d20_retak_buaya || 0)));
    const d10_retak_melintang = Math.max(0, Math.round(Number(body.d10_retak_melintang || 0)));
    const d00_retak_memanjang = Math.max(0, Math.round(Number(body.d00_retak_memanjang || 0)));

    const max_d40_area_ratio = Math.min(1, Math.max(0, Number(body.max_d40_area_ratio || 0)));
    const total_damage_area_ratio = Math.min(
      1,
      Math.max(0, Number(body.total_damage_area_ratio || 0))
    );

    const scored = computePriorityScore(
      {
        D40: d40_lubang,
        D20: d20_retak_buaya,
        D10: d10_retak_melintang,
        D00: d00_retak_memanjang,
      },
      {
        maxD40AreaRatio: max_d40_area_ratio,
        totalDamageAreaRatio: total_damage_area_ratio,
      }
    );

    const avg_confidence = Math.min(1, Math.max(0, Number(body.avg_confidence || 0)));
    const inference_ms = Math.max(0, Math.round(Number(body.inference_ms || 0)));
    const catatan = body.catatan ? String(body.catatan).slice(0, 600) : null;

    // Hanya izinkan data URL gambar terkompresi (< ~250 KB) atau path sampel lokal
    const isSafeThumb =
      typeof body.thumbnail_url === "string" &&
      body.thumbnail_url.length < 350000 &&
      (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.thumbnail_url) ||
        /^\/samples\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(body.thumbnail_url));
    const thumbnail_url = isSafeThumb ? body.thumbnail_url : null;

    // Selalu tempelkan identitas pelapor dari sesi server (abaikan field client)
    const reporter_id = session.id;
    const reporter_name = session.name;

    if (!isTiDbConfigured()) {
      const localReport: RoadReport = {
        id: `local-${Date.now()}`,
        nama_jalan,
        latitude,
        longitude,
        d40_lubang,
        d20_retak_buaya,
        d10_retak_melintang,
        d00_retak_memanjang,
        skor_prioritas: scored.score,
        kategori_urgensi: scored.category,
        status_pu: "Dilaporkan",
        avg_confidence,
        inference_ms,
        catatan: catatan ?? undefined,
        thumbnail_url: thumbnail_url ?? undefined,
        reporter_id,
        reporter_name,
        created_at: new Date().toISOString(),
      };
      return NextResponse.json({ source: "fallback", report: localReport }, { status: 201 });
    }

    await ensureRoadReportsTable();
    const db = getTiDbPool();
    const [res] = await db.execute<ResultSetHeader>(
      `INSERT INTO road_reports
        (nama_jalan, latitude, longitude, d40_lubang, d20_retak_buaya, d10_retak_melintang, d00_retak_memanjang, skor_prioritas, kategori_urgensi, status_pu, avg_confidence, inference_ms, catatan, thumbnail_url, reporter_id, reporter_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Dilaporkan', ?, ?, ?, ?, ?, ?)`,
      [
        nama_jalan,
        latitude,
        longitude,
        d40_lubang,
        d20_retak_buaya,
        d10_retak_melintang,
        d00_retak_memanjang,
        scored.score,
        scored.category,
        avg_confidence,
        inference_ms,
        catatan,
        thumbnail_url,
        reporter_id,
        reporter_name,
      ]
    );

    const created: RoadReport = {
      id: String(res.insertId),
      nama_jalan,
      latitude,
      longitude,
      d40_lubang,
      d20_retak_buaya,
      d10_retak_melintang,
      d00_retak_memanjang,
      skor_prioritas: scored.score,
      kategori_urgensi: scored.category,
      status_pu: "Dilaporkan",
      avg_confidence,
      inference_ms,
      catatan: catatan ?? undefined,
      thumbnail_url: thumbnail_url ?? undefined,
      reporter_id,
      reporter_name,
      created_at: new Date().toISOString(),
    };

    return NextResponse.json({ source: "tidb", report: created }, { status: 201 });
  } catch (err) {
    console.error("TiDB POST error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan laporan ke database." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu sebagai Petugas Dinas PU." },
      { status: 401 }
    );
  }
  if (session.role !== "pu_officer") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Petugas Dinas PU yang dapat memverifikasi laporan." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const status_pu = String(body.status_pu || "") as PuStatus;
    const hasCatatan = typeof body.catatan === "string";
    const catatan = hasCatatan ? body.catatan.trim().slice(0, 600) || null : undefined;

    const allowed: PuStatus[] = ["Dilaporkan", "Diverifikasi", "Selesai Diperbaiki"];
    if (!id || !allowed.includes(status_pu)) {
      return NextResponse.json(
        { error: "Parameter id atau status_pu tidak valid." },
        { status: 400 }
      );
    }

    if (!isTiDbConfigured() || id.startsWith("seed-") || id.startsWith("local-")) {
      return NextResponse.json({
        source: "fallback",
        id,
        status_pu,
        ...(hasCatatan ? { catatan: catatan ?? undefined } : {}),
      });
    }

    await ensureRoadReportsTable();
    const db = getTiDbPool();
    if (hasCatatan) {
      await db.execute(
        `UPDATE road_reports SET status_pu = ?, catatan = ? WHERE id = ?`,
        [status_pu, catatan, Number(id)]
      );
    } else {
      await db.execute(`UPDATE road_reports SET status_pu = ? WHERE id = ?`, [
        status_pu,
        Number(id),
      ]);
    }

    return NextResponse.json({
      source: "tidb",
      id,
      status_pu,
      ...(hasCatatan ? { catatan: catatan ?? undefined } : {}),
    });
  } catch (err) {
    console.error("TiDB PATCH error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui status verifikasi Dinas PU." },
      { status: 500 }
    );
  }
}
