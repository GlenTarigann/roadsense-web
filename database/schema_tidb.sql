-- ============================================================================
-- RoadSense AI — Skema Database MySQL TiDB Cloud Serverless
-- Cara pakai: Buka TiDB Cloud Console -> Cluster -> SQL Editor -> Paste & Run!
-- ============================================================================

CREATE DATABASE IF NOT EXISTS roadsense_ai;
USE roadsense_ai;

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('citizen', 'pu_officer') NOT NULL DEFAULT 'citizen',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_prioritas (skor_prioritas DESC),
    INDEX idx_status (status_pu),
    INDEX idx_reporter (reporter_id),
    INDEX idx_created (created_at DESC)
);
