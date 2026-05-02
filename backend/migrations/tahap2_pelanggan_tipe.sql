-- ============================================================
-- TAHAP 2 — Migrasi: Tambah kolom tipe ke tabel pelanggan
-- Jalankan query ini di phpMyAdmin / MySQL Workbench
-- ============================================================

-- 1. Tambah kolom tipe (perorangan/perusahaan)
ALTER TABLE pelanggan 
ADD COLUMN tipe ENUM('perorangan', 'perusahaan') NOT NULL DEFAULT 'perorangan' 
AFTER no_hp;

-- 2. Update data existing: yang punya nama_perusahaan → tipe perusahaan
UPDATE pelanggan 
SET tipe = 'perusahaan' 
WHERE nama_perusahaan IS NOT NULL AND nama_perusahaan != '';

-- 3. Verifikasi hasil
SELECT tipe, COUNT(*) AS jumlah FROM pelanggan GROUP BY tipe;
