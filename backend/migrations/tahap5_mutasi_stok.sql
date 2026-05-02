-- ============================================================
-- TAHAP 5 — Migrasi: Tabel mutasi_stok
-- Disesuaikan untuk MySQL 5.7 / 8.x
-- nama_bahan (VARCHAR) sebagai FK ke bahan_baku.nama (PK)
-- ============================================================

CREATE TABLE IF NOT EXISTS mutasi_stok (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nama_bahan      VARCHAR(50)            NOT NULL COMMENT 'FK ke bahan_baku.nama',
    tipe            ENUM('masuk','keluar') NOT NULL,
    jumlah          DECIMAL(12,2)          NOT NULL,
    keterangan      TEXT                   NULL,
    referensi_id    VARCHAR(50)            NULL COMMENT 'ID pesanan atau pengadaan terkait',
    dibuat_oleh     VARCHAR(50)            NULL,
    dibuat_pada     TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_mutasi_tgl       (dibuat_pada),
    INDEX idx_mutasi_bahan_tgl (nama_bahan, dibuat_pada),
    INDEX idx_mutasi_tipe      (tipe),
    FOREIGN KEY (nama_bahan) REFERENCES bahan_baku(nama) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Verifikasi
DESCRIBE mutasi_stok;
SELECT COUNT(*) AS total_mutasi FROM mutasi_stok;
