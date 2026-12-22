import mysql, { Pool, RowDataPacket } from "mysql2/promise";
import { DEMO_ACCOUNTS, hashPassword } from "./auth";

let pool: Pool | null = null;
let reportsTableInitialized = false;
let usersTableInitialized = false;

export function isTiDbConfigured(): boolean {
  return Boolean(
    process.env.TIDB_HOST &&
      process.env.TIDB_USER &&
      process.env.TIDB_PASSWORD &&
      process.env.TIDB_DATABASE
  );
}

export function getTiDbPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.TIDB_HOST,
      port: Number(process.env.TIDB_PORT || 4000),
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE,
      ssl: {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true,
      },
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      connectTimeout: 8000,
    });
  }
  return pool;
}

export async function ensureRoadReportsTable(): Promise<void> {
  if (reportsTableInitialized) return;
  const db = getTiDbPool();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS road_reports (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      nama_jalan VARCHAR(255) NOT NULL,
      latitude DECIMAL(10, 7) NOT NULL,
      longitude DECIMAL(10, 7) NOT NULL,
      d40_lubang INT NOT NULL DEFAULT 0,
      d20_retak_buaya INT NOT NULL DEFAULT 0,
      d10_retak_melintang INT NOT NULL DEFAULT 0,
      d00_retak_memanjang INT NOT NULL DEFAULT 0,
      skor_prioritas INT NOT NULL DEFAULT 0,
      kategori_urgensi VARCHAR(32) NOT NULL DEFAULT 'Rendah',
      status_pu VARCHAR(32) NOT NULL DEFAULT 'Dilaporkan',
      avg_confidence DECIMAL(5, 3) NOT NULL DEFAULT 0.000,
      inference_ms INT NOT NULL DEFAULT 0,
      catatan TEXT NULL,
      thumbnail_url MEDIUMTEXT NULL,
      reporter_id VARCHAR(64) NULL,
      reporter_name VARCHAR(120) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Tambah kolom reporter secara non-destruktif bila tabel sudah ada sebelum fitur Auth
  const [cols] = await db.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'road_reports'
       AND COLUMN_NAME IN ('reporter_id', 'reporter_name')`
  );
  const existing = new Set(cols.map((c) => String(c.COLUMN_NAME)));
  if (!existing.has("reporter_id")) {
    await db.execute(`ALTER TABLE road_reports ADD COLUMN reporter_id VARCHAR(64) NULL`);
  }
  if (!existing.has("reporter_name")) {
    await db.execute(`ALTER TABLE road_reports ADD COLUMN reporter_name VARCHAR(120) NULL`);
  }

  reportsTableInitialized = true;
}

export async function ensureUsersTable(): Promise<void> {
  if (usersTableInitialized) return;
  const db = getTiDbPool();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('citizen', 'pu_officer') NOT NULL DEFAULT 'citizen',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Auto-seed 2 akun demo secara aman (tidak menimpa jika sudah ada)
  for (const acc of DEMO_ACCOUNTS) {
    await db.execute(
      `INSERT IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
      [acc.id, acc.name, acc.email, hashPassword(acc.password), acc.role]
    );
  }

  usersTableInitialized = true;
}
