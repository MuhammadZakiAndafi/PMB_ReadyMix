ALTER TABLE pelanggan 
ADD COLUMN npwp VARCHAR(30) NULL,
ADD COLUMN no_kk VARCHAR(30) NULL;

ALTER TABLE pesanan
ADD COLUMN dpp DECIMAL(15,2) DEFAULT 0,
ADD COLUMN ppn_persentase DECIMAL(5,2) DEFAULT 0,
ADD COLUMN ppn DECIMAL(15,2) DEFAULT 0,
ADD COLUMN tagihan_kolektif_id INT NULL,
MODIFY COLUMN metode_bayar ENUM('tunai','termin','tempo') NOT NULL;

CREATE TABLE tagihan_kolektif (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nomor_invoice VARCHAR(30) NOT NULL UNIQUE,
    pelanggan_id INT NOT NULL,
    lokasi_id INT NOT NULL,
    periode_bulan VARCHAR(20) NOT NULL,
    total_dpp DECIMAL(15,2) DEFAULT 0,
    total_ppn DECIMAL(15,2) DEFAULT 0,
    grand_total DECIMAL(15,2) DEFAULT 0,
    status ENUM('menunggu_pembayaran','review_pembayaran','lunas','dibatalkan') DEFAULT 'menunggu_pembayaran',
    file_invoice VARCHAR(255) NULL,
    file_bukti_bayar VARCHAR(255) NULL,
    catatan TEXT NULL,
    dibuat_oleh VARCHAR(50) NULL,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pelanggan_id) REFERENCES pelanggan(id),
    FOREIGN KEY (lokasi_id) REFERENCES lokasi_proyek(id)
);

ALTER TABLE pesanan ADD CONSTRAINT fk_tagihan_kolektif FOREIGN KEY (tagihan_kolektif_id) REFERENCES tagihan_kolektif(id);

INSERT INTO parameter_sistem (kunci, nilai, keterangan) VALUES ('ppn_persentase', '11', 'Persentase Pajak Pertambahan Nilai (PPN)');
