-- ============================================================
-- TAHAP 3 — Migrasi: Tambah kolom survei ke tabel pesanan
-- Jalankan query ini di phpMyAdmin / MySQL Workbench
-- ============================================================

ALTER TABLE pesanan
ADD COLUMN petugas_survei   VARCHAR(50)   NULL AFTER status,
ADD COLUMN jadwal_survei    DATETIME      NULL AFTER petugas_survei,
ADD COLUMN foto_survei      VARCHAR(255)  NULL AFTER jadwal_survei,
ADD COLUMN waktu_survei     DATETIME      NULL AFTER foto_survei,
ADD COLUMN hasil_volume_est DECIMAL(8,2)  NULL AFTER waktu_survei,
ADD COLUMN hasil_catatan    TEXT          NULL AFTER hasil_volume_est;

-- Verifikasi
DESCRIBE pesanan;
