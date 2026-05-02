-- MariaDB dump 10.17  Distrib 10.4.11-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: pmb_readymix
-- ------------------------------------------------------
-- Server version	10.4.11-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `bahan_baku`
--

DROP TABLE IF EXISTS `bahan_baku`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bahan_baku` (
  `nama` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Nama bahan sebagai Natural Key: Semen, Pasir, Split, …',
  `satuan` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `stok_saat_ini` decimal(15,2) DEFAULT 0.00,
  `stok_minimum` decimal(15,2) DEFAULT 0.00 COMMENT 'Batas minimal — notifikasi kritis jika stok ≤ nilai ini',
  PRIMARY KEY (`nama`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master stok bahan baku produksi';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `detail_kendaraan_kirim`
--

DROP TABLE IF EXISTS `detail_kendaraan_kirim`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `detail_kendaraan_kirim` (
  `pesanan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `no_polisi` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `volume_muatan_m3` decimal(10,2) DEFAULT NULL COMMENT 'Volume beton yang dibawa truk ini',
  `status` enum('antri','berangkat','tiba','selesai_bongkar') COLLATE utf8mb4_unicode_ci DEFAULT 'antri',
  `berangkat_pada` datetime DEFAULT NULL,
  `tiba_pada` datetime DEFAULT NULL,
  `selesai_bongkar_pada` datetime DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`pesanan_id`,`no_polisi`),
  KEY `no_polisi` (`no_polisi`),
  CONSTRAINT `detail_kendaraan_kirim_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pengiriman` (`pesanan_id`) ON DELETE CASCADE,
  CONSTRAINT `detail_kendaraan_kirim_ibfk_2` FOREIGN KEY (`no_polisi`) REFERENCES `kendaraan` (`no_polisi`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Status per truk mixer dalam satu pengiriman';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `invoice`
--

DROP TABLE IF EXISTS `invoice`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `invoice` (
  `nomor_invoice` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Contoh: INV-ORD-20260429-0005',
  `pesanan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tanggal_terbit` date DEFAULT NULL,
  `jatuh_tempo` date DEFAULT NULL,
  `total_dpp` decimal(15,2) DEFAULT 0.00,
  `total_ppn` decimal(15,2) DEFAULT 0.00,
  `grand_total` decimal(15,2) DEFAULT 0.00,
  `sisa_tagihan` decimal(15,2) DEFAULT 0.00,
  `status_pembayaran` enum('belum_bayar','sebagian','lunas') COLLATE utf8mb4_unicode_ci DEFAULT 'belum_bayar',
  `file_invoice_pdf` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nomor_kolektif` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  `diperbarui_pada` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`nomor_invoice`),
  UNIQUE KEY `nomor_pesanan` (`pesanan_id`),
  KEY `invoice_ibfk_2` (`nomor_kolektif`),
  CONSTRAINT `invoice_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`id`) ON DELETE CASCADE,
  CONSTRAINT `invoice_ibfk_2` FOREIGN KEY (`nomor_kolektif`) REFERENCES `tagihan_kolektif` (`nomor_kolektif`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `item_pengajuan_stok`
--

DROP TABLE IF EXISTS `item_pengajuan_stok`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `item_pengajuan_stok` (
  `nomor_pengajuan` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nama_bahan` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `qty_diajukan` decimal(10,2) NOT NULL,
  `alasan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `qty_dibeli` decimal(10,2) DEFAULT 0.00,
  `qty_diterima` decimal(10,2) DEFAULT 0.00,
  PRIMARY KEY (`nomor_pengajuan`,`nama_bahan`),
  KEY `nama_bahan` (`nama_bahan`),
  CONSTRAINT `item_pengajuan_stok_ibfk_1` FOREIGN KEY (`nomor_pengajuan`) REFERENCES `pengajuan_stok` (`nomor_pengajuan`) ON DELETE CASCADE,
  CONSTRAINT `item_pengajuan_stok_ibfk_2` FOREIGN KEY (`nama_bahan`) REFERENCES `bahan_baku` (`nama`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detail bahan per pengajuan stok';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `kendaraan`
--

DROP TABLE IF EXISTS `kendaraan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kendaraan` (
  `no_polisi` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Nomor polisi kendaraan sebagai Natural Key',
  `jenis` enum('mixer','pompa') COLLATE utf8mb4_unicode_ci NOT NULL,
  `kapasitas_m3` decimal(10,2) DEFAULT 0.00,
  `nama_pengemudi` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `no_hp_pengemudi` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('siaga','bertugas','servis') COLLATE utf8mb4_unicode_ci DEFAULT 'siaga',
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`no_polisi`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Armada kendaraan (mixer & pompa)';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `log_aktivitas`
--

DROP TABLE IF EXISTS `log_aktivitas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `log_aktivitas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pengguna` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `aksi` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `detail` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `pengguna` (`pengguna`),
  CONSTRAINT `log_aktivitas_ibfk_1` FOREIGN KEY (`pengguna`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=46 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Audit trail aktivitas pengguna';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `log_harga_mutu`
--

DROP TABLE IF EXISTS `log_harga_mutu`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `log_harga_mutu` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `kode_mutu` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `harga_lama` decimal(15,2) NOT NULL,
  `harga_baru` decimal(15,2) NOT NULL,
  `diubah_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `kode_mutu` (`kode_mutu`),
  KEY `diubah_oleh` (`diubah_oleh`),
  CONSTRAINT `log_harga_mutu_ibfk_1` FOREIGN KEY (`kode_mutu`) REFERENCES `mutu_beton` (`kode`) ON DELETE CASCADE,
  CONSTRAINT `log_harga_mutu_ibfk_2` FOREIGN KEY (`diubah_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Audit trail perubahan harga mutu beton';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `log_status_pesanan`
--

DROP TABLE IF EXISTS `log_status_pesanan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `log_status_pesanan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pesanan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status_dari` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status_ke` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `diubah_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `keterangan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `diubah_oleh` (`diubah_oleh`),
  KEY `log_status_pesanan_ibfk_1` (`pesanan_id`),
  CONSTRAINT `log_status_pesanan_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`id`) ON DELETE CASCADE,
  CONSTRAINT `log_status_pesanan_ibfk_2` FOREIGN KEY (`diubah_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Riwayat perubahan status pesanan';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `lokasi_proyek`
--

DROP TABLE IF EXISTS `lokasi_proyek`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lokasi_proyek` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pelanggan_id` int(11) NOT NULL,
  `nama_lokasi` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Label singkat misal: Proyek Gedung A Padang',
  `alamat_lengkap` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `jarak_km` decimal(10,2) DEFAULT 0.00 COMMENT 'Jarak dari pabrik ke lokasi (km)',
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `pelanggan_id` (`pelanggan_id`),
  CONSTRAINT `lokasi_proyek_ibfk_1` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Lokasi proyek tersimpan milik pelanggan';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `mutasi_stok`
--

DROP TABLE IF EXISTS `mutasi_stok`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `mutasi_stok` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nama_bahan` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `jenis_mutasi` enum('masuk','keluar') COLLATE utf8mb4_unicode_ci NOT NULL,
  `jumlah` decimal(15,2) NOT NULL,
  `referensi_tipe` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Nilai: produksi | pembelian',
  `referensi_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'pesanan.id atau pembelian_stok.id',
  `dicatat_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `nama_bahan` (`nama_bahan`),
  KEY `dicatat_oleh` (`dicatat_oleh`),
  CONSTRAINT `mutasi_stok_ibfk_1` FOREIGN KEY (`nama_bahan`) REFERENCES `bahan_baku` (`nama`) ON DELETE SET NULL,
  CONSTRAINT `mutasi_stok_ibfk_2` FOREIGN KEY (`dicatat_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Audit trail semua mutasi stok bahan baku';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `mutu_beton`
--

DROP TABLE IF EXISTS `mutu_beton`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `mutu_beton` (
  `kode` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Kode mutu misal K-225, K-300',
  `harga_per_m3` decimal(15,2) NOT NULL,
  `deskripsi` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `resep_semen_kg` decimal(10,2) DEFAULT 0.00,
  `resep_pasir_kg` decimal(10,2) DEFAULT 0.00,
  `resep_split_kg` decimal(10,2) DEFAULT 0.00,
  `resep_obat_liter` decimal(10,2) DEFAULT 0.00,
  `resep_air_liter` decimal(10,2) DEFAULT 0.00,
  `aktif` tinyint(1) DEFAULT 1,
  `diperbarui_pada` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`kode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master mutu beton & resep campuran';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `parameter_sistem`
--

DROP TABLE IF EXISTS `parameter_sistem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `parameter_sistem` (
  `kunci` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nilai` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `keterangan` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`kunci`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Key-value konfigurasi sistem';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pelanggan`
--

DROP TABLE IF EXISTS `pelanggan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pelanggan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `no_hp` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nama` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nama_perusahaan` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `no_hp_alternatif` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `catatan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  `diperbarui_pada` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `tipe` enum('perorangan','perusahaan') COLLATE utf8mb4_unicode_ci DEFAULT 'perorangan',
  `npwp` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `no_kk` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Data master pelanggan';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pembayaran`
--

DROP TABLE IF EXISTS `pembayaran`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pembayaran` (
  `nomor_kwitansi` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Contoh: PAY-20260429-001',
  `nomor_invoice` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `jenis` enum('dp','pelunasan','tunai') COLLATE utf8mb4_unicode_ci NOT NULL,
  `jumlah` decimal(15,2) NOT NULL,
  `file_bukti` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('menunggu_review','disetujui','ditolak') COLLATE utf8mb4_unicode_ci DEFAULT 'menunggu_review',
  `catatan_verifikator` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `diverifikasi_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `diverifikasi_pada` datetime DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`nomor_kwitansi`),
  KEY `pembayaran_ibfk_1` (`nomor_invoice`),
  KEY `pembayaran_ibfk_2` (`diverifikasi_oleh`),
  CONSTRAINT `pembayaran_ibfk_1` FOREIGN KEY (`nomor_invoice`) REFERENCES `invoice` (`nomor_invoice`) ON DELETE CASCADE,
  CONSTRAINT `pembayaran_ibfk_2` FOREIGN KEY (`diverifikasi_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pembelian_stok`
--

DROP TABLE IF EXISTS `pembelian_stok`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pembelian_stok` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nomor_pengajuan` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nama_bahan` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `qty_dibeli` decimal(10,2) NOT NULL,
  `total_biaya` decimal(15,2) NOT NULL,
  `tanggal_beli` date DEFAULT NULL,
  `catatan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `nomor_pengajuan` (`nomor_pengajuan`),
  KEY `nama_bahan` (`nama_bahan`),
  KEY `dibuat_oleh` (`dibuat_oleh`),
  CONSTRAINT `pembelian_stok_ibfk_1` FOREIGN KEY (`nomor_pengajuan`) REFERENCES `pengajuan_stok` (`nomor_pengajuan`) ON DELETE SET NULL,
  CONSTRAINT `pembelian_stok_ibfk_2` FOREIGN KEY (`nama_bahan`) REFERENCES `bahan_baku` (`nama`) ON DELETE CASCADE,
  CONSTRAINT `pembelian_stok_ibfk_3` FOREIGN KEY (`dibuat_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Catatan pembelian aktual ke supplier';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `penerimaan_stok`
--

DROP TABLE IF EXISTS `penerimaan_stok`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `penerimaan_stok` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pembelian_stok_id` int(11) NOT NULL,
  `qty_diterima` decimal(10,2) NOT NULL,
  `tanggal_terima` date DEFAULT NULL,
  `catatan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `diterima_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `pembelian_stok_id` (`pembelian_stok_id`),
  KEY `diterima_oleh` (`diterima_oleh`),
  CONSTRAINT `penerimaan_stok_ibfk_1` FOREIGN KEY (`pembelian_stok_id`) REFERENCES `pembelian_stok` (`id`) ON DELETE CASCADE,
  CONSTRAINT `penerimaan_stok_ibfk_2` FOREIGN KEY (`diterima_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Konfirmasi penerimaan barang di gudang';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pengajuan_stok`
--

DROP TABLE IF EXISTS `pengajuan_stok`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pengajuan_stok` (
  `nomor_pengajuan` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Format: SR-YYYYMMDD-XXXX',
  `diajukan_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('menunggu','disetujui','ditolak','menunggu_tiba','selesai') COLLATE utf8mb4_unicode_ci DEFAULT 'menunggu',
  `alasan_tolak` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  `diperbarui_pada` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`nomor_pengajuan`),
  KEY `diajukan_oleh` (`diajukan_oleh`),
  CONSTRAINT `pengajuan_stok_ibfk_1` FOREIGN KEY (`diajukan_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Header pengajuan pembelian stok bahan baku';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pengguna`
--

DROP TABLE IF EXISTS `pengguna`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pengguna` (
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nama_lengkap` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `peran` enum('super_admin','admin_sales','admin_keuangan','tim_produksi','tim_lapangan') COLLATE utf8mb4_unicode_ci NOT NULL,
  `no_hp` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `aktif` tinyint(1) DEFAULT 1,
  `login_terakhir` timestamp NULL DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Akun pengguna staff internal';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pengiriman`
--

DROP TABLE IF EXISTS `pengiriman`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pengiriman` (
  `pesanan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'PFK ke pesanan (1:1)',
  `nomor_surat_jalan` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Format: SJ-YYYYMMDD-XXXX',
  `file_surat_jalan` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pic_lapangan` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Username tim lapangan yang ditugaskan',
  `no_polisi_pompa` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Kendaraan pompa (opsional, jika perlu_pompa = TRUE)',
  `hasil_uji_slump` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_uji_slump` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `uji_slump_pada` datetime DEFAULT NULL,
  `selesai_bongkar_pada` datetime DEFAULT NULL,
  `selesai_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`pesanan_id`),
  UNIQUE KEY `nomor_surat_jalan` (`nomor_surat_jalan`),
  KEY `pic_lapangan` (`pic_lapangan`),
  KEY `no_polisi_pompa` (`no_polisi_pompa`),
  KEY `selesai_oleh` (`selesai_oleh`),
  CONSTRAINT `pengiriman_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`id`) ON DELETE CASCADE,
  CONSTRAINT `pengiriman_ibfk_2` FOREIGN KEY (`pic_lapangan`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL,
  CONSTRAINT `pengiriman_ibfk_3` FOREIGN KEY (`no_polisi_pompa`) REFERENCES `kendaraan` (`no_polisi`) ON DELETE SET NULL,
  CONSTRAINT `pengiriman_ibfk_4` FOREIGN KEY (`selesai_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Surat jalan & data pengiriman (1:1 dengan pesanan)';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pesanan`
--

DROP TABLE IF EXISTS `pesanan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pesanan` (
  `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Format: ORD-YYYYMMDD-XXXX',
  `pelanggan_id` int(11) NOT NULL,
  `lokasi_id` int(11) NOT NULL COMMENT 'Wajib dipilih dari lokasi_proyek yang sudah tersimpan',
  `kode_mutu` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `harga_snapshot_per_m3` decimal(15,2) NOT NULL,
  `nama_proyek` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `volume_m3` decimal(10,2) DEFAULT NULL,
  `perlu_survei` tinyint(1) DEFAULT 0,
  `jadwal_survei` datetime DEFAULT NULL,
  `perlu_uji_lab` tinyint(1) DEFAULT 0,
  `perlu_uji_slump` tinyint(1) DEFAULT 0,
  `perlu_pompa` tinyint(1) DEFAULT 0,
  `tambahan_obat_liter` decimal(10,2) DEFAULT 0.00,
  `biaya_pompa_snapshot` decimal(15,2) DEFAULT 0.00,
  `biaya_obat_snapshot` decimal(15,2) DEFAULT 0.00,
  `metode_bayar` enum('tunai','termin','tempo') COLLATE utf8mb4_unicode_ci NOT NULL,
  `dp_jumlah` decimal(15,2) DEFAULT 0.00 COMMENT 'Hanya diisi jika metode_bayar = termin',
  `dp_persentase` int(11) DEFAULT NULL,
  `tenggat_pelunasan` date DEFAULT NULL,
  `status` enum('menunggu_survei','menunggu_pembayaran','review_pembayaran','antrian_produksi','sedang_produksi','sedang_kirim','menunggu_pelunasan','review_pelunasan','menunggu_konfirmasi_selesai','selesai','dibatalkan') COLLATE utf8mb4_unicode_ci DEFAULT 'menunggu_survei',
  `dibuat_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  `diperbarui_pada` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `jadwal_produksi` datetime DEFAULT NULL,
  `petugas_survei` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `waktu_survei` datetime DEFAULT NULL,
  `hasil_catatan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hasil_volume_est` decimal(10,2) DEFAULT NULL,
  `foto_survei` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dpp` decimal(15,2) DEFAULT 0.00,
  `ppn_persentase` decimal(5,2) DEFAULT 0.00,
  `ppn` decimal(15,2) DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `pelanggan_id` (`pelanggan_id`),
  KEY `lokasi_id` (`lokasi_id`),
  KEY `kode_mutu` (`kode_mutu`),
  KEY `dibuat_oleh` (`dibuat_oleh`),
  CONSTRAINT `pesanan_ibfk_1` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan` (`id`),
  CONSTRAINT `pesanan_ibfk_2` FOREIGN KEY (`lokasi_id`) REFERENCES `lokasi_proyek` (`id`),
  CONSTRAINT `pesanan_ibfk_3` FOREIGN KEY (`kode_mutu`) REFERENCES `mutu_beton` (`kode`) ON DELETE SET NULL,
  CONSTRAINT `pesanan_ibfk_4` FOREIGN KEY (`dibuat_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pesanan beton dari pelanggan';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `produksi`
--

DROP TABLE IF EXISTS `produksi`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `produksi` (
  `pesanan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'FK & PK sekaligus — relasi 1:1 dengan pesanan',
  `semen_terpakai_kg` decimal(10,2) DEFAULT NULL,
  `pasir_terpakai_kg` decimal(10,2) DEFAULT NULL,
  `split_terpakai_kg` decimal(10,2) DEFAULT NULL,
  `obat_terpakai_liter` decimal(10,2) DEFAULT NULL,
  `air_terpakai_liter` decimal(10,2) DEFAULT NULL,
  `hasil_uji_lab` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_uji_lab` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `uji_lab_pada` datetime DEFAULT NULL,
  `uji_lab_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dikerjakan_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dimulai_pada` datetime DEFAULT NULL,
  `selesai_pada` datetime DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`pesanan_id`),
  KEY `uji_lab_oleh` (`uji_lab_oleh`),
  KEY `dikerjakan_oleh` (`dikerjakan_oleh`),
  CONSTRAINT `produksi_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`id`) ON DELETE CASCADE,
  CONSTRAINT `produksi_ibfk_2` FOREIGN KEY (`uji_lab_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL,
  CONSTRAINT `produksi_ibfk_3` FOREIGN KEY (`dikerjakan_oleh`) REFERENCES `pengguna` (`username`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Data produksi per pesanan';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tagihan_kolektif`
--

DROP TABLE IF EXISTS `tagihan_kolektif`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tagihan_kolektif` (
  `nomor_kolektif` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Contoh: INV-KOL-20260430-388',
  `pelanggan_id` int(11) NOT NULL,
  `lokasi_id` int(11) NOT NULL,
  `periode_bulan` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_dpp` decimal(15,2) DEFAULT 0.00,
  `total_ppn` decimal(15,2) DEFAULT 0.00,
  `grand_total` decimal(15,2) DEFAULT 0.00,
  `status` enum('menunggu_pembayaran','review_pembayaran','lunas','dibatalkan') COLLATE utf8mb4_unicode_ci DEFAULT 'menunggu_pembayaran',
  `file_invoice` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_bukti_bayar` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `catatan` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_oleh` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  `diperbarui_pada` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`nomor_kolektif`),
  KEY `tagihan_kolektif_ibfk_1` (`pelanggan_id`),
  KEY `tagihan_kolektif_ibfk_2` (`lokasi_id`),
  CONSTRAINT `tagihan_kolektif_ibfk_1` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan` (`id`),
  CONSTRAINT `tagihan_kolektif_ibfk_2` FOREIGN KEY (`lokasi_id`) REFERENCES `lokasi_proyek` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-30 10:39:02
