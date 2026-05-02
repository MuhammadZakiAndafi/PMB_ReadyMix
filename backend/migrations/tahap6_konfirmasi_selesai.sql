-- Tahap 6: Tambah status 'menunggu_konfirmasi_selesai' untuk alur konfirmasi akhir keuangan
-- Setelah pengiriman tunai selesai, pesanan masuk ke status ini sebelum keuangan konfirmasi

ALTER TABLE pesanan 
MODIFY COLUMN status ENUM(
    'menunggu_survei',
    'menunggu_pembayaran',
    'review_pembayaran',
    'antrian_produksi',
    'sedang_produksi',
    'sedang_kirim',
    'menunggu_pelunasan',
    'review_pelunasan',
    'menunggu_konfirmasi_selesai',
    'selesai',
    'dibatalkan'
) NOT NULL DEFAULT 'menunggu_pembayaran';
