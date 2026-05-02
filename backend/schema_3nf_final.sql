-- ============================================================
-- SKEMA DATABASE PMB READY-MIX — 3NF FINAL
-- Versi: 3NF Final v3 (Natural Keys + lokasi_proyek)
-- ============================================================

CREATE DATABASE IF NOT EXISTS pmb_readymix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pmb_readymix;
SET FOREIGN_KEY_CHECKS = 0;

-- ════════════════════════════════════════════════
-- GRUP 1: KONFIGURASI & AKSES
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS parameter_sistem (
    kunci       VARCHAR(50) PRIMARY KEY,
    nilai       VARCHAR(255) NOT NULL,
    keterangan  VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pengguna (
    username        VARCHAR(50) PRIMARY KEY,
    nama_lengkap    VARCHAR(100) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    peran           ENUM('super_admin','admin_sales','admin_keuangan','tim_produksi','tim_lapangan') NOT NULL,
    no_hp           VARCHAR(20),
    aktif           BOOLEAN DEFAULT TRUE,
    login_terakhir  TIMESTAMP NULL,
    dibuat_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 2: MASTER DATA
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS pelanggan (
    no_hp               VARCHAR(20) PRIMARY KEY,
    nama                VARCHAR(100) NOT NULL,
    nama_perusahaan     VARCHAR(150),
    email               VARCHAR(100),
    no_hp_alternatif    VARCHAR(20),
    catatan             TEXT,
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Lokasi proyek tersimpan milik pelanggan
-- Wajib ada satu baris sebelum pesanan dibuat (lokasi_id NOT NULL di pesanan)
CREATE TABLE IF NOT EXISTS lokasi_proyek (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    no_hp_pelanggan     VARCHAR(20) NOT NULL,
    nama_lokasi         VARCHAR(150) NOT NULL,
    alamat_lengkap      TEXT NOT NULL,
    latitude            DECIMAL(10,8),
    longitude           DECIMAL(11,8),
    jarak_km            DECIMAL(10,2) DEFAULT 0,
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (no_hp_pelanggan) REFERENCES pelanggan(no_hp) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS mutu_beton (
    kode                VARCHAR(20) PRIMARY KEY,
    harga_per_m3        DECIMAL(15,2) NOT NULL,
    deskripsi           VARCHAR(255),
    resep_semen_kg      DECIMAL(10,2) DEFAULT 0,
    resep_pasir_kg      DECIMAL(10,2) DEFAULT 0,
    resep_split_kg      DECIMAL(10,2) DEFAULT 0,
    resep_obat_liter    DECIMAL(10,2) DEFAULT 0,
    resep_air_liter     DECIMAL(10,2) DEFAULT 0,
    aktif               BOOLEAN DEFAULT TRUE,
    diperbarui_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS log_harga_mutu (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    kode_mutu       VARCHAR(20) NOT NULL,
    harga_lama      DECIMAL(15,2) NOT NULL,
    harga_baru      DECIMAL(15,2) NOT NULL,
    diubah_oleh     VARCHAR(50),
    dibuat_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kode_mutu)   REFERENCES mutu_beton(kode) ON DELETE CASCADE,
    FOREIGN KEY (diubah_oleh) REFERENCES pengguna(username) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kendaraan (
    no_polisi       VARCHAR(20) PRIMARY KEY,
    jenis           ENUM('mixer','pompa') NOT NULL,
    kapasitas_m3    DECIMAL(10,2) DEFAULT 0,
    nama_pengemudi  VARCHAR(100),
    no_hp_pengemudi VARCHAR(20),
    status          ENUM('siaga','bertugas','servis') DEFAULT 'siaga',
    dibuat_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bahan_baku (
    nama            VARCHAR(50) PRIMARY KEY,
    satuan          VARCHAR(20) NOT NULL,
    stok_saat_ini   DECIMAL(15,2) DEFAULT 0,
    stok_minimum    DECIMAL(15,2) DEFAULT 0
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 3: PESANAN
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS pesanan (
    id                      VARCHAR(20) PRIMARY KEY,   -- ORD-YYYYMMDD-XXXX
    kode_mutu               VARCHAR(20),
    lokasi_id               INT NOT NULL,              -- wajib, FK ke lokasi_proyek
    -- Snapshot harga saat order (tidak berubah walau master berubah)
    harga_snapshot_per_m3   DECIMAL(15,2) NOT NULL,
    nama_proyek             VARCHAR(255) NOT NULL,
    volume_m3               DECIMAL(10,2),
    perlu_survei            BOOLEAN DEFAULT FALSE,
    jadwal_survei           DATETIME,
    perlu_uji_lab           BOOLEAN DEFAULT FALSE,
    perlu_uji_slump         BOOLEAN DEFAULT FALSE,
    perlu_pompa             BOOLEAN DEFAULT FALSE,
    tambahan_obat_liter     DECIMAL(10,2) DEFAULT 0,
    biaya_pompa_snapshot    DECIMAL(15,2) DEFAULT 0,
    biaya_obat_snapshot     DECIMAL(15,2) DEFAULT 0,
    metode_bayar            ENUM('tunai','termin') NOT NULL,
    dp_jumlah               DECIMAL(15,2) DEFAULT 0,
    tenggat_pelunasan       DATE,
    status                  ENUM(
                                'menunggu_survei',
                                'menunggu_pembayaran',
                                'review_pembayaran',
                                'antrian_produksi',
                                'sedang_produksi',
                                'sedang_kirim',
                                'menunggu_pelunasan',
                                'review_pelunasan',
                                'selesai',
                                'dibatalkan'
                            ) DEFAULT 'menunggu_survei',
    dibuat_oleh             VARCHAR(50),
    dibuat_pada             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (kode_mutu)       REFERENCES mutu_beton(kode)    ON DELETE SET NULL,
    FOREIGN KEY (lokasi_id)       REFERENCES lokasi_proyek(id)   ON DELETE RESTRICT,
    FOREIGN KEY (dibuat_oleh)     REFERENCES pengguna(username)  ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS log_status_pesanan (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    pesanan_id  VARCHAR(20) NOT NULL,
    status_dari VARCHAR(50),
    status_ke   VARCHAR(50) NOT NULL,
    diubah_oleh VARCHAR(50),
    keterangan  TEXT,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)  REFERENCES pesanan(id)          ON DELETE CASCADE,
    FOREIGN KEY (diubah_oleh) REFERENCES pengguna(username)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 4: KEUANGAN
-- ════════════════════════════════════════════════

-- Menggabungkan tabel payments + invoices (relasi 1:1)
-- nomor_invoice NULL sampai status = 'disetujui'
CREATE TABLE IF NOT EXISTS pembayaran (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    pesanan_id          VARCHAR(20) NOT NULL,
    jenis               ENUM('dp','pelunasan','tunai') NOT NULL,
    jumlah              DECIMAL(15,2) NOT NULL,
    file_bukti          VARCHAR(255) NOT NULL,
    status              ENUM('pending','disetujui','ditolak') DEFAULT 'pending',
    nomor_invoice       VARCHAR(50) UNIQUE,
    file_invoice        VARCHAR(255),
    diverifikasi_oleh   VARCHAR(50),
    diverifikasi_pada   DATETIME,
    catatan_verifikator TEXT,
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)        REFERENCES pesanan(id)          ON DELETE CASCADE,
    FOREIGN KEY (diverifikasi_oleh) REFERENCES pengguna(username)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 5: PRODUKSI
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS produksi (
    pesanan_id          VARCHAR(20) PRIMARY KEY,   -- FK & PK (relasi 1:1)
    semen_terpakai_kg   DECIMAL(10,2),
    pasir_terpakai_kg   DECIMAL(10,2),
    split_terpakai_kg   DECIMAL(10,2),
    obat_terpakai_liter DECIMAL(10,2),
    air_terpakai_liter  DECIMAL(10,2),
    hasil_uji_lab       VARCHAR(255),
    file_uji_lab        VARCHAR(255),
    uji_lab_pada        DATETIME,
    uji_lab_oleh        VARCHAR(50),
    dikerjakan_oleh     VARCHAR(50),
    dimulai_pada        DATETIME,
    selesai_pada        DATETIME,
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)     REFERENCES pesanan(id)         ON DELETE CASCADE,
    FOREIGN KEY (uji_lab_oleh)   REFERENCES pengguna(username)  ON DELETE SET NULL,
    FOREIGN KEY (dikerjakan_oleh)REFERENCES pengguna(username)  ON DELETE SET NULL
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 6: PENGIRIMAN
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS pengiriman (
    pesanan_id              VARCHAR(20) PRIMARY KEY,   -- PFK ke pesanan (1:1)
    nomor_surat_jalan       VARCHAR(30) UNIQUE NOT NULL, -- SJ-YYYYMMDD-XXXX
    file_surat_jalan        VARCHAR(255),
    pic_lapangan            VARCHAR(50),
    no_polisi_pompa         VARCHAR(20),
    hasil_uji_slump         VARCHAR(50),
    foto_uji_slump          VARCHAR(255),
    uji_slump_pada          DATETIME,
    selesai_bongkar_pada    DATETIME,
    selesai_oleh            VARCHAR(50),
    dibuat_pada             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)      REFERENCES pesanan(id)          ON DELETE CASCADE,
    FOREIGN KEY (pic_lapangan)    REFERENCES pengguna(username)   ON DELETE SET NULL,
    FOREIGN KEY (no_polisi_pompa) REFERENCES kendaraan(no_polisi) ON DELETE SET NULL,
    FOREIGN KEY (selesai_oleh)    REFERENCES pengguna(username)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- Junction table M:N pengiriman ↔ kendaraan (truk mixer)
CREATE TABLE IF NOT EXISTS detail_kendaraan_kirim (
    pesanan_id              VARCHAR(20) NOT NULL,
    no_polisi               VARCHAR(20) NOT NULL,
    volume_muatan_m3        DECIMAL(10,2),
    status                  ENUM('antri','berangkat','tiba','selesai_bongkar') DEFAULT 'antri',
    berangkat_pada          DATETIME,
    tiba_pada               DATETIME,
    selesai_bongkar_pada    DATETIME,
    dibuat_pada             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pesanan_id, no_polisi),
    FOREIGN KEY (pesanan_id) REFERENCES pengiriman(pesanan_id) ON DELETE CASCADE,
    FOREIGN KEY (no_polisi)  REFERENCES kendaraan(no_polisi)   ON DELETE CASCADE
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 7: MANAJEMEN STOK
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS pengajuan_stok (
    nomor_pengajuan     VARCHAR(30) PRIMARY KEY,   -- SR-YYYYMMDD-XXXX
    diajukan_oleh       VARCHAR(50),
    status              ENUM('menunggu','disetujui','ditolak','menunggu_tiba','selesai') DEFAULT 'menunggu',
    alasan_tolak        TEXT,
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (diajukan_oleh) REFERENCES pengguna(username) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Detail bahan per pengajuan (junction M:N)
CREATE TABLE IF NOT EXISTS item_pengajuan_stok (
    nomor_pengajuan     VARCHAR(30) NOT NULL,
    nama_bahan          VARCHAR(50) NOT NULL,
    qty_diajukan        DECIMAL(10,2) NOT NULL,
    alasan              TEXT,
    qty_dibeli          DECIMAL(10,2) DEFAULT 0,
    qty_diterima        DECIMAL(10,2) DEFAULT 0,
    PRIMARY KEY (nomor_pengajuan, nama_bahan),
    FOREIGN KEY (nomor_pengajuan) REFERENCES pengajuan_stok(nomor_pengajuan) ON DELETE CASCADE,
    FOREIGN KEY (nama_bahan)      REFERENCES bahan_baku(nama)                ON DELETE CASCADE
) ENGINE=InnoDB;

-- Catatan pembelian aktual ke supplier oleh Admin Keuangan
CREATE TABLE IF NOT EXISTS pembelian_stok (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    nomor_pengajuan     VARCHAR(30),
    nama_bahan          VARCHAR(50) NOT NULL,
    qty_dibeli          DECIMAL(10,2) NOT NULL,
    total_biaya         DECIMAL(15,2) NOT NULL,
    tanggal_beli        DATE,
    catatan             TEXT,
    dibuat_oleh         VARCHAR(50),
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nomor_pengajuan) REFERENCES pengajuan_stok(nomor_pengajuan) ON DELETE SET NULL,
    FOREIGN KEY (nama_bahan)      REFERENCES bahan_baku(nama)                ON DELETE CASCADE,
    FOREIGN KEY (dibuat_oleh)     REFERENCES pengguna(username)              ON DELETE SET NULL
) ENGINE=InnoDB;

-- Konfirmasi penerimaan barang di gudang
CREATE TABLE IF NOT EXISTS penerimaan_stok (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    pembelian_stok_id   INT NOT NULL,
    qty_diterima        DECIMAL(10,2) NOT NULL,
    tanggal_terima      DATE,
    catatan             TEXT,
    diterima_oleh       VARCHAR(50),
    dibuat_pada         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pembelian_stok_id) REFERENCES pembelian_stok(id)    ON DELETE CASCADE,
    FOREIGN KEY (diterima_oleh)     REFERENCES pengguna(username)    ON DELETE SET NULL
) ENGINE=InnoDB;

-- Audit trail semua mutasi stok (masuk & keluar)
-- referensi_tipe: 'produksi' | 'pembelian'
-- referensi_id:   pesanan.id | pembelian_stok.id
CREATE TABLE IF NOT EXISTS mutasi_stok (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nama_bahan      VARCHAR(50),
    jenis_mutasi    ENUM('masuk','keluar') NOT NULL,
    jumlah          DECIMAL(15,2) NOT NULL,
    referensi_tipe  VARCHAR(20),
    referensi_id    VARCHAR(30),
    dicatat_oleh    VARCHAR(50),
    dibuat_pada     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nama_bahan)   REFERENCES bahan_baku(nama)       ON DELETE SET NULL,
    FOREIGN KEY (dicatat_oleh) REFERENCES pengguna(username)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- ════════════════════════════════════════════════
-- GRUP 8: LOG AKTIVITAS
-- ════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS log_aktivitas (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    pengguna    VARCHAR(50),
    aksi        VARCHAR(255) NOT NULL,
    detail      TEXT,
    ip_address  VARCHAR(50),
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pengguna) REFERENCES pengguna(username) ON DELETE SET NULL
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ════════════════════════════════════════════════
-- DATA AWAL (SEED)
-- ════════════════════════════════════════════════

INSERT IGNORE INTO parameter_sistem (kunci, nilai, keterangan) VALUES
('radius_kota_km',  '10',      'Radius dalam kota (km). Lebih dari ini = luar kota.'),
('pembagi_obat_km', '20',      'Setiap kelipatan X km di luar kota = +1 liter obat kimia.'),
('biaya_pompa',     '500000',  'Biaya sewa mobil pompa per order (Rupiah).'),
('pusat_latitude',  '-0.305',  'Koordinat latitude pusat kota.'),
('pusat_longitude', '100.369', 'Koordinat longitude pusat kota.');

-- Password default: admin123
INSERT IGNORE INTO pengguna (username, nama_lengkap, password_hash, peran, no_hp) VALUES
('superadmin',    'Super Admin',     '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'super_admin',     '081200000000'),
('adminsales',    'Admin Sales',     '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'admin_sales',     '081200000001'),
('adminkeuangan', 'Admin Keuangan',  '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'admin_keuangan',  '081200000002'),
('timproduksi',   'Kepala Produksi', '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'tim_produksi',    '081200000003'),
('timlapangan',   'Tim Lapangan',    '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'tim_lapangan',    '081200000004');

INSERT IGNORE INTO mutu_beton (kode, harga_per_m3, deskripsi, resep_semen_kg, resep_pasir_kg, resep_split_kg, resep_obat_liter, resep_air_liter) VALUES
('K-175', 1180000, 'Lantai Dasar / Pondasi Ringan',  326, 760, 1029, 0, 215),
('K-225', 1300000, 'Struktur Standar',               371, 698, 1047, 0, 215),
('K-250', 1350000, 'Struktur Berat / Kolom',         384, 692, 1039, 0, 215),
('K-300', 1450000, 'Jalan Raya / Rigid Pavement',    413, 681, 1021, 0, 215),
('K-350', 1500000, 'Jembatan / Struktur Masif',      448, 667, 1000, 0, 215);

INSERT IGNORE INTO bahan_baku (nama, satuan, stok_saat_ini, stok_minimum) VALUES
('Semen', 'kg',    50000,   10000),
('Pasir', 'kg',    100000,  20000),
('Split', 'kg',    150000,  30000),
('Obat',  'liter', 500,     100),
('Air',   'liter', 1000000, 0);

INSERT IGNORE INTO kendaraan (no_polisi, jenis, kapasitas_m3, nama_pengemudi, no_hp_pengemudi) VALUES
('BA 8821 XA', 'mixer', 7.0, 'Budi Santoso', '085200001111'),
('BA 1192 MX', 'mixer', 5.0, 'Andi Hidayat', '085200002222'),
('B 9912 QQ',  'pompa', 0.0, 'Slamet',       '085200003333');
