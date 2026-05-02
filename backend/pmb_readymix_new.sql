-- ============================================================
--  DATABASE PMB READY-MIX — SCHEMA 3NF FINAL
--  PT Panca Mulia Beton
--  Versi  : 3NF Final v4 (Production-Ready)
--  Charset: utf8mb4 / utf8mb4_unicode_ci
--  Dibuat : 2026-04-21
-- ============================================================
-- Cara pakai:
--   mysql -u root -p < pmb_readymix_new.sql
--   atau kopi-tempel di MySQL Workbench / phpMyAdmin
-- ============================================================

-- ──────────────────────────────────────────────────────────
--  BUAT DATABASE BARU
-- ──────────────────────────────────────────────────────────
DROP DATABASE IF EXISTS pmb_readymix;
CREATE DATABASE pmb_readymix
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE pmb_readymix;

SET FOREIGN_KEY_CHECKS = 0;
SET time_zone = '+07:00';

-- ════════════════════════════════════════════════════════════
--  GRUP 1 — KONFIGURASI & AKSES
-- ════════════════════════════════════════════════════════════

-- 1.1  Parameter Sistem (singleton key-value)
CREATE TABLE parameter_sistem (
    kunci           VARCHAR(50)     PRIMARY KEY,
    nilai           VARCHAR(255)    NOT NULL,
    keterangan      VARCHAR(255)
) ENGINE=InnoDB COMMENT='Key-value konfigurasi sistem';

-- 1.2  Pengguna (staff internal)
CREATE TABLE pengguna (
    username        VARCHAR(50)     PRIMARY KEY,
    nama_lengkap    VARCHAR(100)    NOT NULL,
    password_hash   VARCHAR(255)    NOT NULL,
    peran           ENUM(
                        'super_admin',
                        'admin_sales',
                        'admin_keuangan',
                        'tim_produksi',
                        'tim_lapangan'
                    )               NOT NULL,
    no_hp           VARCHAR(20),
    aktif           BOOLEAN         DEFAULT TRUE,
    login_terakhir  TIMESTAMP       NULL,
    dibuat_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Akun pengguna staff internal';

-- ════════════════════════════════════════════════════════════
--  GRUP 2 — MASTER DATA
-- ════════════════════════════════════════════════════════════

-- 2.1  Pelanggan
CREATE TABLE pelanggan (
    id                  INT             AUTO_INCREMENT PRIMARY KEY,
    no_hp               VARCHAR(20),
    nama                VARCHAR(100)    NOT NULL,
    nama_perusahaan     VARCHAR(150),
    email               VARCHAR(100),
    no_hp_alternatif    VARCHAR(20),
    catatan             TEXT,
    dibuat_pada         TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
                        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Data master pelanggan';

-- 2.2  Lokasi Proyek (milik satu pelanggan, bisa banyak)
CREATE TABLE lokasi_proyek (
    id                  INT             AUTO_INCREMENT PRIMARY KEY,
    pelanggan_id        INT             NOT NULL,
    nama_lokasi         VARCHAR(150)    NOT NULL
        COMMENT 'Label singkat misal: Proyek Gedung A Padang',
    alamat_lengkap      TEXT            NOT NULL,
    latitude            DECIMAL(10,8),
    longitude           DECIMAL(11,8),
    jarak_km            DECIMAL(10,2)   DEFAULT 0
        COMMENT 'Jarak dari pabrik ke lokasi (km)',
    dibuat_pada         TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pelanggan_id)
        REFERENCES pelanggan(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Lokasi proyek tersimpan milik pelanggan';

-- 2.3  Mutu Beton
CREATE TABLE mutu_beton (
    kode                VARCHAR(20)     PRIMARY KEY
        COMMENT 'Kode mutu misal K-225, K-300',
    harga_per_m3        DECIMAL(15,2)   NOT NULL,
    deskripsi           VARCHAR(255),
    resep_semen_kg      DECIMAL(10,2)   DEFAULT 0,
    resep_pasir_kg      DECIMAL(10,2)   DEFAULT 0,
    resep_split_kg      DECIMAL(10,2)   DEFAULT 0,
    resep_obat_liter    DECIMAL(10,2)   DEFAULT 0,
    resep_air_liter     DECIMAL(10,2)   DEFAULT 0,
    aktif               BOOLEAN         DEFAULT TRUE,
    diperbarui_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
                        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Master mutu beton & resep campuran';

-- 2.4  Log Riwayat Harga Mutu
CREATE TABLE log_harga_mutu (
    id              INT             AUTO_INCREMENT PRIMARY KEY,
    kode_mutu       VARCHAR(20)     NOT NULL,
    harga_lama      DECIMAL(15,2)   NOT NULL,
    harga_baru      DECIMAL(15,2)   NOT NULL,
    diubah_oleh     VARCHAR(50),
    dibuat_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kode_mutu)
        REFERENCES mutu_beton(kode)
        ON DELETE CASCADE,
    FOREIGN KEY (diubah_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Audit trail perubahan harga mutu beton';

-- 2.5  Kendaraan  (Natural Key: no_polisi)
CREATE TABLE kendaraan (
    no_polisi       VARCHAR(20)     PRIMARY KEY
        COMMENT 'Nomor polisi kendaraan sebagai Natural Key',
    jenis           ENUM('mixer','pompa')   NOT NULL,
    kapasitas_m3    DECIMAL(10,2)   DEFAULT 0,
    nama_pengemudi  VARCHAR(100),
    no_hp_pengemudi VARCHAR(20),
    status          ENUM('siaga','bertugas','servis')   DEFAULT 'siaga',
    dibuat_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Armada kendaraan (mixer & pompa)';

-- 2.6  Bahan Baku  (Natural Key: nama bahan)
CREATE TABLE bahan_baku (
    nama            VARCHAR(50)     PRIMARY KEY
        COMMENT 'Nama bahan sebagai Natural Key: Semen, Pasir, Split, …',
    satuan          VARCHAR(20)     NOT NULL,
    stok_saat_ini   DECIMAL(15,2)   DEFAULT 0,
    stok_minimum    DECIMAL(15,2)   DEFAULT 0
        COMMENT 'Batas minimal — notifikasi kritis jika stok ≤ nilai ini'
) ENGINE=InnoDB COMMENT='Master stok bahan baku produksi';

-- ════════════════════════════════════════════════════════════
--  GRUP 3 — PESANAN
-- ════════════════════════════════════════════════════════════

-- 3.1  Pesanan
CREATE TABLE pesanan (
    id                      VARCHAR(20)     PRIMARY KEY
        COMMENT 'Format: ORD-YYYYMMDD-XXXX',
    pelanggan_id            INT             NOT NULL,
    lokasi_id               INT             NOT NULL
        COMMENT 'Wajib dipilih dari lokasi_proyek yang sudah tersimpan',
    kode_mutu               VARCHAR(20),

    -- Snapshot harga saat pesanan dibuat
    -- (tidak berubah meski harga master diubah kemudian)
    harga_snapshot_per_m3   DECIMAL(15,2)   NOT NULL,

    nama_proyek             VARCHAR(255)    NOT NULL,
    volume_m3               DECIMAL(10,2),

    -- Kebutuhan tambahan
    perlu_survei            BOOLEAN         DEFAULT FALSE,
    jadwal_survei           DATETIME,
    perlu_uji_lab           BOOLEAN         DEFAULT FALSE,
    perlu_uji_slump         BOOLEAN         DEFAULT FALSE,
    perlu_pompa             BOOLEAN         DEFAULT FALSE,
    tambahan_obat_liter     DECIMAL(10,2)   DEFAULT 0,
    biaya_pompa_snapshot    DECIMAL(15,2)   DEFAULT 0,
    biaya_obat_snapshot     DECIMAL(15,2)   DEFAULT 0,

    -- Pembayaran
    metode_bayar            ENUM('tunai','termin')  NOT NULL,
    dp_jumlah               DECIMAL(15,2)   DEFAULT 0
        COMMENT 'Hanya diisi jika metode_bayar = termin',
    dp_persentase           INT             DEFAULT NULL,
    tenggat_pelunasan       DATE,

    -- Status alur kerja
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
                            )               DEFAULT 'menunggu_survei',

    dibuat_oleh             VARCHAR(50),
    dibuat_pada             TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada         TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
                            ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (pelanggan_id)
        REFERENCES pelanggan(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (lokasi_id)
        REFERENCES lokasi_proyek(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (kode_mutu)
        REFERENCES mutu_beton(kode)
        ON DELETE SET NULL,
    FOREIGN KEY (dibuat_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Pesanan beton dari pelanggan';

-- 3.2  Log Status Pesanan (audit trail)
CREATE TABLE log_status_pesanan (
    id              INT             AUTO_INCREMENT PRIMARY KEY,
    pesanan_id      VARCHAR(20)     NOT NULL,
    status_dari     VARCHAR(50),
    status_ke       VARCHAR(50)     NOT NULL,
    diubah_oleh     VARCHAR(50),
    keterangan      TEXT,
    dibuat_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)
        REFERENCES pesanan(id)
        ON DELETE CASCADE,
    FOREIGN KEY (diubah_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Riwayat perubahan status pesanan';

-- ════════════════════════════════════════════════════════════
--  GRUP 4 — KEUANGAN
-- ════════════════════════════════════════════════════════════

-- 4.1  Pembayaran  (gabungan invoice + payment — relasi N:1 ke pesanan)
CREATE TABLE pembayaran (
    id                      INT             AUTO_INCREMENT PRIMARY KEY,
    pesanan_id              VARCHAR(20)     NOT NULL,
    jenis                   ENUM('dp','pelunasan','tunai')  NOT NULL,
    jumlah                  DECIMAL(15,2)   NOT NULL,
    file_bukti              VARCHAR(255)    NOT NULL
        COMMENT 'Path file/foto bukti bayar yang diunggah pelanggan',

    -- Review & persetujuan
    status                  ENUM('menunggu_review','disetujui','ditolak')
                            DEFAULT 'menunggu_review',
    catatan_verifikator     TEXT,
    diverifikasi_oleh       VARCHAR(50),
    diverifikasi_pada       DATETIME,

    -- Invoice (diisi setelah disetujui)
    nomor_invoice           VARCHAR(50)     UNIQUE,
    file_invoice            VARCHAR(255),

    dibuat_pada             TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (pesanan_id)
        REFERENCES pesanan(id)
        ON DELETE CASCADE,
    FOREIGN KEY (diverifikasi_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Pembayaran & invoice pesanan (DP, pelunasan, tunai)';

-- ════════════════════════════════════════════════════════════
--  GRUP 5 — PRODUKSI
-- ════════════════════════════════════════════════════════════

-- 5.1  Produksi  (1:1 dengan pesanan)
CREATE TABLE produksi (
    pesanan_id              VARCHAR(20)     PRIMARY KEY
        COMMENT 'FK & PK sekaligus — relasi 1:1 dengan pesanan',
    semen_terpakai_kg       DECIMAL(10,2),
    pasir_terpakai_kg       DECIMAL(10,2),
    split_terpakai_kg       DECIMAL(10,2),
    obat_terpakai_liter     DECIMAL(10,2),
    air_terpakai_liter      DECIMAL(10,2),
    hasil_uji_lab           VARCHAR(255),
    file_uji_lab            VARCHAR(255),
    uji_lab_pada            DATETIME,
    uji_lab_oleh            VARCHAR(50),
    dikerjakan_oleh         VARCHAR(50),
    dimulai_pada            DATETIME,
    selesai_pada            DATETIME,
    dibuat_pada             TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)
        REFERENCES pesanan(id)
        ON DELETE CASCADE,
    FOREIGN KEY (uji_lab_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL,
    FOREIGN KEY (dikerjakan_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Data produksi per pesanan';

-- ════════════════════════════════════════════════════════════
--  GRUP 6 — PENGIRIMAN
-- ════════════════════════════════════════════════════════════

-- 6.1  Pengiriman / Surat Jalan  (1:1 dengan pesanan)
CREATE TABLE pengiriman (
    pesanan_id              VARCHAR(20)     PRIMARY KEY
        COMMENT 'PFK ke pesanan (1:1)',
    nomor_surat_jalan       VARCHAR(30)     UNIQUE NOT NULL
        COMMENT 'Format: SJ-YYYYMMDD-XXXX',
    file_surat_jalan        VARCHAR(255),
    pic_lapangan            VARCHAR(50)
        COMMENT 'Username tim lapangan yang ditugaskan',
    no_polisi_pompa         VARCHAR(20)
        COMMENT 'Kendaraan pompa (opsional, jika perlu_pompa = TRUE)',
    hasil_uji_slump         VARCHAR(50),
    foto_uji_slump          VARCHAR(255),
    uji_slump_pada          DATETIME,
    selesai_bongkar_pada    DATETIME,
    selesai_oleh            VARCHAR(50),
    dibuat_pada             TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pesanan_id)
        REFERENCES pesanan(id)
        ON DELETE CASCADE,
    FOREIGN KEY (pic_lapangan)
        REFERENCES pengguna(username)
        ON DELETE SET NULL,
    FOREIGN KEY (no_polisi_pompa)
        REFERENCES kendaraan(no_polisi)
        ON DELETE SET NULL,
    FOREIGN KEY (selesai_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Surat jalan & data pengiriman (1:1 dengan pesanan)';

-- 6.2  Detail Kendaraan Kirim  (junction M:N: pengiriman ↔ kendaraan)
--      Satu surat jalan bisa menggunakan beberapa truk mixer
CREATE TABLE detail_kendaraan_kirim (
    pesanan_id              VARCHAR(20)     NOT NULL,
    no_polisi               VARCHAR(20)     NOT NULL,
    volume_muatan_m3        DECIMAL(10,2)
        COMMENT 'Volume beton yang dibawa truk ini',
    status                  ENUM(
                                'antri',
                                'berangkat',
                                'tiba',
                                'selesai_bongkar'
                            )               DEFAULT 'antri',
    berangkat_pada          DATETIME,
    tiba_pada               DATETIME,
    selesai_bongkar_pada    DATETIME,
    dibuat_pada             TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pesanan_id, no_polisi),
    FOREIGN KEY (pesanan_id)
        REFERENCES pengiriman(pesanan_id)
        ON DELETE CASCADE,
    FOREIGN KEY (no_polisi)
        REFERENCES kendaraan(no_polisi)
        ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Status per truk mixer dalam satu pengiriman';

-- ════════════════════════════════════════════════════════════
--  GRUP 7 — MANAJEMEN STOK
-- ════════════════════════════════════════════════════════════

-- 7.1  Pengajuan Stok (header)
CREATE TABLE pengajuan_stok (
    nomor_pengajuan     VARCHAR(30)     PRIMARY KEY
        COMMENT 'Format: SR-YYYYMMDD-XXXX',
    diajukan_oleh       VARCHAR(50),
    status              ENUM(
                            'menunggu',
                            'disetujui',
                            'ditolak',
                            'menunggu_tiba',
                            'selesai'
                        )               DEFAULT 'menunggu',
    alasan_tolak        TEXT,
    dibuat_pada         TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
                        ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (diajukan_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Header pengajuan pembelian stok bahan baku';

-- 7.2  Item Pengajuan Stok  (detail bahan per pengajuan)
CREATE TABLE item_pengajuan_stok (
    nomor_pengajuan     VARCHAR(30)     NOT NULL,
    nama_bahan          VARCHAR(50)     NOT NULL,
    qty_diajukan        DECIMAL(10,2)   NOT NULL,
    alasan              TEXT,
    qty_dibeli          DECIMAL(10,2)   DEFAULT 0,
    qty_diterima        DECIMAL(10,2)   DEFAULT 0,
    PRIMARY KEY (nomor_pengajuan, nama_bahan),
    FOREIGN KEY (nomor_pengajuan)
        REFERENCES pengajuan_stok(nomor_pengajuan)
        ON DELETE CASCADE,
    FOREIGN KEY (nama_bahan)
        REFERENCES bahan_baku(nama)
        ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Detail bahan per pengajuan stok';

-- 7.3  Pembelian Stok  (catatan beli aktual ke supplier)
CREATE TABLE pembelian_stok (
    id                  INT             AUTO_INCREMENT PRIMARY KEY,
    nomor_pengajuan     VARCHAR(30),
    nama_bahan          VARCHAR(50)     NOT NULL,
    qty_dibeli          DECIMAL(10,2)   NOT NULL,
    total_biaya         DECIMAL(15,2)   NOT NULL,
    tanggal_beli        DATE,
    catatan             TEXT,
    dibuat_oleh         VARCHAR(50),
    dibuat_pada         TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nomor_pengajuan)
        REFERENCES pengajuan_stok(nomor_pengajuan)
        ON DELETE SET NULL,
    FOREIGN KEY (nama_bahan)
        REFERENCES bahan_baku(nama)
        ON DELETE CASCADE,
    FOREIGN KEY (dibuat_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Catatan pembelian aktual ke supplier';

-- 7.4  Penerimaan Stok  (konfirmasi penerimaan barang di gudang)
CREATE TABLE penerimaan_stok (
    id                  INT             AUTO_INCREMENT PRIMARY KEY,
    pembelian_stok_id   INT             NOT NULL,
    qty_diterima        DECIMAL(10,2)   NOT NULL,
    tanggal_terima      DATE,
    catatan             TEXT,
    diterima_oleh       VARCHAR(50),
    dibuat_pada         TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pembelian_stok_id)
        REFERENCES pembelian_stok(id)
        ON DELETE CASCADE,
    FOREIGN KEY (diterima_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Konfirmasi penerimaan barang di gudang';

-- 7.5  Mutasi Stok  (audit trail semua keluar-masuk stok)
CREATE TABLE mutasi_stok (
    id              INT             AUTO_INCREMENT PRIMARY KEY,
    nama_bahan      VARCHAR(50),
    jenis_mutasi    ENUM('masuk','keluar')  NOT NULL,
    jumlah          DECIMAL(15,2)   NOT NULL,
    referensi_tipe  VARCHAR(20)
        COMMENT 'Nilai: produksi | pembelian',
    referensi_id    VARCHAR(30)
        COMMENT 'pesanan.id atau pembelian_stok.id',
    dicatat_oleh    VARCHAR(50),
    dibuat_pada     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nama_bahan)
        REFERENCES bahan_baku(nama)
        ON DELETE SET NULL,
    FOREIGN KEY (dicatat_oleh)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Audit trail semua mutasi stok bahan baku';

-- ════════════════════════════════════════════════════════════
--  GRUP 8 — LOG AKTIVITAS
-- ════════════════════════════════════════════════════════════

CREATE TABLE log_aktivitas (
    id          INT             AUTO_INCREMENT PRIMARY KEY,
    pengguna    VARCHAR(50),
    aksi        VARCHAR(255)    NOT NULL,
    detail      TEXT,
    ip_address  VARCHAR(50),
    dibuat_pada TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pengguna)
        REFERENCES pengguna(username)
        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Audit trail aktivitas pengguna';

-- ════════════════════════════════════════════════════════════
SET FOREIGN_KEY_CHECKS = 1;
-- ════════════════════════════════════════════════════════════


-- ════════════════════════════════════════════════════════════
--  DATA AWAL (SEED)
-- ════════════════════════════════════════════════════════════

-- ── Parameter Sistem ────────────────────────────────────────
INSERT INTO parameter_sistem (kunci, nilai, keterangan) VALUES
('radius_kota_km',  '10',       'Radius dalam kota (km). Di atas ini = luar kota'),
('pembagi_obat_km', '20',       'Setiap kelipatan X km di luar kota = +1 liter obat'),
('biaya_pompa',     '500000',   'Biaya sewa mobil pompa per pesanan (Rupiah)'),
('pusat_latitude',  '-0.305',   'Koordinat latitude pusat/lokasi pabrik'),
('pusat_longitude', '100.369',  'Koordinat longitude pusat/lokasi pabrik');

-- ── Pengguna Default ────────────────────────────────────────
-- Password semua akun: admin123
-- Hash bcrypt rounds=10:
-- $2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.
INSERT INTO pengguna (username, nama_lengkap, password_hash, peran, no_hp) VALUES
('superadmin',    'Super Administrator', '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'super_admin',     '081200000000'),
('adminsales',    'Admin Sales',         '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'admin_sales',     '081200000001'),
('adminkeuangan', 'Admin Keuangan',      '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'admin_keuangan',  '081200000002'),
('timproduksi',   'Kepala Produksi',     '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'tim_produksi',    '081200000003'),
('timlapangan',   'Tim Lapangan',        '$2b$10$iCTJ1zlAr.FbOEke4V.DSOoIDvbJ3Db7JDRw.cDJaANCIbzvYBIh.', 'tim_lapangan',    '081200000004');

-- ── Mutu Beton ──────────────────────────────────────────────
-- Resep berdasarkan SNI 03-2834-2000 (kg/m³ beton)
INSERT INTO mutu_beton (kode, harga_per_m3, deskripsi, resep_semen_kg, resep_pasir_kg, resep_split_kg, resep_obat_liter, resep_air_liter) VALUES
('K-100', 1050000, 'Pengisi / Non-Struktural',              247, 869, 999,  0, 215),
('K-175', 1180000, 'Lantai Dasar / Pondasi Ringan',         326, 760, 1029, 0, 215),
('K-225', 1300000, 'Struktur Standar (Kolom, Balok, Plat)', 371, 698, 1047, 0, 215),
('K-250', 1350000, 'Struktur Berat / Kolom Utama',          384, 692, 1039, 0, 215),
('K-300', 1450000, 'Jalan Raya / Rigid Pavement',           413, 681, 1021, 0, 215),
('K-350', 1500000, 'Jembatan / Struktur Masif',             448, 667, 1000, 0, 215),
('K-400', 1650000, 'Konstruksi Khusus / High Strength',     494, 621,  992, 0, 215);

-- ── Bahan Baku ──────────────────────────────────────────────
INSERT INTO bahan_baku (nama, satuan, stok_saat_ini, stok_minimum) VALUES
('Semen', 'kg',    50000,   10000),
('Pasir', 'kg',    100000,  20000),
('Split', 'kg',    150000,  30000),
('Obat',  'liter', 500,     100),
('Air',   'liter', 1000000, 0);

-- ── Kendaraan ───────────────────────────────────────────────
INSERT INTO kendaraan (no_polisi, jenis, kapasitas_m3, nama_pengemudi, no_hp_pengemudi, status) VALUES
('BA 8821 XA', 'mixer', 7.0, 'Budi Santoso',  '085200001111', 'siaga'),
('BA 1192 MX', 'mixer', 5.0, 'Andi Hidayat',  '085200002222', 'siaga'),
('BA 4456 KL', 'mixer', 7.0, 'Rudi Hermawan', '085200004444', 'siaga'),
('B  9912 QQ', 'pompa', 0.0, 'Slamet Riyadi', '085200003333', 'siaga');

-- ════════════════════════════════════════════════════════════
--  VERIFIKASI
-- ════════════════════════════════════════════════════════════
SELECT 'Database pmb_readymix berhasil dibuat!' AS status;
SELECT TABLE_NAME AS nama_tabel, TABLE_ROWS AS estimasi_baris, TABLE_COMMENT AS keterangan
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'pmb_readymix'
ORDER BY TABLE_NAME;
