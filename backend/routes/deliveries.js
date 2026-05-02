const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const pdfGenerator = require('../utils/pdfGenerator');
const upload       = require('../middleware/upload');

// ── Helper: generate nomor surat jalan ──────────────────────────────────────
async function generateNomorSJ() {
    const date   = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `SJ-${date}-`;
    const [rows] = await pool.query(
        'SELECT nomor_surat_jalan FROM pengiriman WHERE nomor_surat_jalan LIKE ? ORDER BY nomor_surat_jalan DESC LIMIT 1',
        [prefix + '%']
    );
    const seq = rows.length > 0 ? parseInt(rows[0].nomor_surat_jalan.split('-').pop()) + 1 : 1;
    return prefix + seq.toString().padStart(4, '0');
}

// ── POST mulai pengiriman ────────────────────────────────────────────────────
// Body: { daftar_no_polisi: ['BA 8821 XA', ...], pic_lapangan: 'username', no_polisi_pompa: 'B 9912 QQ' }
router.post('/:id/mulai', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const pesananId = req.params.id;
        const { daftar_no_polisi, pic_lapangan, no_polisi_pompa } = req.body;

        if (!daftar_no_polisi || !Array.isArray(daftar_no_polisi) || daftar_no_polisi.length === 0 || !pic_lapangan)
            return res.status(400).json({ message: 'daftar_no_polisi (array) dan pic_lapangan wajib diisi' });

        // Validasi pesanan
        const [pesananRows] = await connection.query(`
            SELECT p.*, pl.nama AS nama_pelanggan, lp.alamat_lengkap, lp.nama_lokasi,
                   mb.kode AS kode_mutu
            FROM pesanan p
            LEFT JOIN pelanggan    pl ON p.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id      = lp.id
            LEFT JOIN mutu_beton   mb ON p.kode_mutu        = mb.kode
            WHERE p.id = ?
        `, [pesananId]);

        if (pesananRows.length === 0) throw new Error('Pesanan tidak ditemukan');
        const pesanan = pesananRows[0];
        if (pesanan.status !== 'sedang_produksi')
            throw new Error(`Status pesanan "${pesanan.status}" — hanya bisa mulai kirim dari status sedang_produksi`);

        // Validasi semua no_polisi ada dan tipe mixer
        const placeholders = daftar_no_polisi.map(() => '?').join(',');
        const [kendaraanRows] = await connection.query(
            `SELECT no_polisi, jenis, nama_pengemudi, kapasitas_m3 FROM kendaraan WHERE no_polisi IN (${placeholders}) AND jenis = 'mixer'`,
            daftar_no_polisi
        );
        if (kendaraanRows.length !== daftar_no_polisi.length)
            throw new Error('Salah satu atau lebih no_polisi tidak valid atau bukan mixer');

        const nomorSJ = await generateNomorSJ();

        // Generate PDF surat jalan
        let fileSJ = '';
        try {
            fileSJ = await pdfGenerator.generateSuratJalanPDF({
                nomorSJ, pesananId,
                namaCustomer:  pesanan.nama_pelanggan || 'Umum',
                namaPelanggan: pesanan.nama_pelanggan || '-',
                namaProyek:    pesanan.nama_proyek || '-',
                alamatProyek:  pesanan.alamat_lengkap || '-',
                volume:        pesanan.volume_m3,
                mutu:          pesanan.kode_mutu,
                perluPompa:    pesanan.perlu_pompa,
                kendaraanList: kendaraanRows,
                picLapangan:   pic_lapangan,
            });
        } catch (e) {
            console.error('PDF SJ error:', e);
            fileSJ = '/uploads/dummy_sj.pdf';
        }

        // Insert pengiriman (satu baris, gabungan surat jalan)
        await connection.query(`
            INSERT INTO pengiriman (nomor_surat_jalan, pesanan_id, file_surat_jalan, pic_lapangan, no_polisi_pompa)
            VALUES (?, ?, ?, ?, ?)
        `, [nomorSJ, pesananId, fileSJ, pic_lapangan, no_polisi_pompa || null]);

        // Insert detail per truk
        for (const noPolisi of daftar_no_polisi) {
            await connection.query(
                'INSERT INTO detail_kendaraan_kirim (pesanan_id, no_polisi) VALUES (?, ?)',
                [pesananId, noPolisi]
            );
            // Tandai kendaraan sedang bertugas
            await connection.query("UPDATE kendaraan SET status = 'bertugas' WHERE no_polisi = ?", [noPolisi]);
        }

        // Update status produksi & pesanan
        await connection.query('UPDATE produksi SET selesai_pada = CURRENT_TIMESTAMP WHERE pesanan_id = ?', [pesananId]);
        await connection.query("UPDATE pesanan SET status = 'sedang_kirim' WHERE id = ?", [pesananId]);
        await connection.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [pesananId, 'sedang_produksi', 'sedang_kirim', req.user.username, `Surat Jalan: ${nomorSJ}`]
        );

        await connection.commit();
        res.json({ message: 'Pengiriman dimulai. Surat Jalan dibuat.', nomor_surat_jalan: nomorSJ });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT update status truk (berangkat/tiba/selesai_bongkar) ─────────────────
// status yang diterima: 'berangkat' | 'tiba' | 'selesai_bongkar'
router.put('/:nomor_sj/truk/:no_polisi/status', authenticateToken, authorizeRoles('tim_lapangan', 'super_admin'), async (req, res) => {
    try {
        const { nomor_sj, no_polisi } = req.params;
        const { status } = req.body; // 'berangkat' | 'tiba' | 'selesai_bongkar'

        // Map status ke kolom waktu yang sesuai
        const VALID_STATUS = {
            berangkat:      { kolom: 'berangkat_pada',      db_status: 'berangkat' },
            tiba:           { kolom: 'tiba_pada',            db_status: 'tiba' },
            selesai_bongkar:{ kolom: 'selesai_bongkar_pada', db_status: 'selesai_bongkar' },
            gagal_kirim:    { kolom: 'selesai_bongkar_pada', db_status: 'gagal_kirim' }, // gagal_kirim juga mengisi kolom akhir
            // Alias lama masih didukung agar tidak break UI yang belum update
            perjalanan:     { kolom: 'berangkat_pada',      db_status: 'berangkat' },
            bongkar:        { kolom: 'selesai_bongkar_pada', db_status: 'selesai_bongkar' },
            selesai:        { kolom: 'selesai_bongkar_pada', db_status: 'selesai_bongkar' },
        };

        const mapping = VALID_STATUS[status];
        if (!mapping) return res.status(400).json({ message: 'Status tidak valid. Gunakan: berangkat, tiba, selesai_bongkar, gagal_kirim' });

        const [sjRows] = await pool.query('SELECT pesanan_id FROM pengiriman WHERE nomor_surat_jalan = ?', [nomor_sj]);
        if (sjRows.length === 0) return res.status(404).json({ message: 'Surat Jalan tidak ditemukan' });
        const pesananId = sjRows[0].pesanan_id;

        await pool.query(
            `UPDATE detail_kendaraan_kirim SET status = ?, ${mapping.kolom} = CURRENT_TIMESTAMP WHERE pesanan_id = ? AND no_polisi = ?`,
            [mapping.db_status, pesananId, no_polisi]
        );

        // Jika selesai bongkar atau gagal kirim, bebaskan kendaraan
        if (mapping.db_status === 'selesai_bongkar' || mapping.db_status === 'gagal_kirim') {
            await pool.query("UPDATE kendaraan SET status = 'siaga' WHERE no_polisi = ?", [no_polisi]);
        }

        res.json({ message: `Status truk ${no_polisi} diperbarui: ${mapping.db_status}` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST selesaikan pengiriman (semua truk sudah bongkar) ───────────────────
router.post('/:nomor_sj/selesai', authenticateToken, authorizeRoles('tim_lapangan', 'super_admin'), async (req, res) => {
    try {
        const { nomor_sj } = req.params;

        const [sjRows] = await pool.query('SELECT * FROM pengiriman WHERE nomor_surat_jalan = ?', [nomor_sj]);
        if (sjRows.length === 0) return res.status(404).json({ message: 'Surat Jalan tidak ditemukan' });
        const sj = sjRows[0];
        const pesananId = sj.pesanan_id;

        // Cek semua truk sudah selesai bongkar
        const [belumSelesai] = await pool.query(
            "SELECT COUNT(*) AS cnt FROM detail_kendaraan_kirim WHERE pesanan_id = ? AND status != 'selesai_bongkar'",
            [pesananId]
        );
        if (belumSelesai[0].cnt > 0)
            return res.status(400).json({ message: 'Tidak semua truk sudah selesai bongkar' });

        await pool.query(
            'UPDATE pengiriman SET selesai_bongkar_pada = CURRENT_TIMESTAMP, selesai_oleh = ? WHERE nomor_surat_jalan = ?',
            [req.user.username, nomor_sj]
        );

        // ── Reset semua truk dalam SJ ini kembali ke 'siaga' ──────────────────
        await pool.query(
            "UPDATE kendaraan SET status = 'siaga' WHERE no_polisi IN (SELECT no_polisi FROM detail_kendaraan_kirim WHERE pesanan_id = ?)",
            [pesananId]
        );
        // Jika ada truk pompa, reset juga
        if (sj.no_polisi_pompa) {
            await pool.query("UPDATE kendaraan SET status = 'siaga' WHERE no_polisi = ?", [sj.no_polisi_pompa]);
        }

        // Tentukan status pesanan selanjutnya
        const [pesananRows] = await pool.query('SELECT metode_bayar, status FROM pesanan WHERE id = ?', [pesananId]);
        const pesanan = pesananRows[0];
        const newStatus = pesanan.metode_bayar === 'termin' ? 'menunggu_pelunasan' : 'menunggu_konfirmasi_selesai';

        await pool.query("UPDATE pesanan SET status = ? WHERE id = ?", [newStatus, pesananId]);
        await pool.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [pesananId, pesanan.status, newStatus, req.user.username, 'Semua bongkar selesai — menunggu konfirmasi keuangan']
        );

        res.json({ message: 'Pengiriman selesai', status_baru: newStatus });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT input hasil uji slump ────────────────────────────────────────────────
router.put('/:nomor_sj/uji-slump', authenticateToken, authorizeRoles('tim_lapangan', 'super_admin'), upload.single('document'), async (req, res) => {
    try {
        const { nomor_sj } = req.params;
        const { hasil } = req.body;
        const fotoUrl = req.file ? `/uploads/${req.file.filename}` : null;

        await pool.query(
            'UPDATE pengiriman SET hasil_uji_slump = ?, foto_uji_slump = ?, uji_slump_pada = CURRENT_TIMESTAMP WHERE nomor_surat_jalan = ?',
            [hasil, fotoUrl, nomor_sj]
        );
        res.json({ message: 'Hasil uji slump berhasil disimpan' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET list pengiriman aktif ─────────────────────────────────────────────────────
router.get('/', authenticateToken, authorizeRoles('tim_produksi', 'tim_lapangan', 'admin_sales', 'admin_keuangan', 'super_admin', 'owner'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT pg.*, p.nama_proyek, p.volume_m3, p.kode_mutu, p.status AS status_pesanan,
                   pl.nama AS nama_pelanggan, lp.alamat_lengkap, lp.nama_lokasi,
                   peng.nama_lengkap AS nama_pic
            FROM pengiriman pg
            JOIN pesanan      p   ON pg.pesanan_id      = p.id
            LEFT JOIN pelanggan  pl  ON p.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id    = lp.id
            LEFT JOIN pengguna  peng ON pg.pic_lapangan  = peng.username
            ORDER BY pg.dibuat_pada DESC
        `);

        // Untuk tiap pengiriman, ambil juga truknya
        const result = await Promise.all(rows.map(async (pg) => {
            const [truk] = await pool.query(`
                SELECT dk.*, k.jenis, k.nama_pengemudi, k.no_hp_pengemudi
                FROM detail_kendaraan_kirim dk
                JOIN kendaraan k ON dk.no_polisi = k.no_polisi
                WHERE dk.pesanan_id = ?
            `, [pg.pesanan_id]);
            return { ...pg, truk };
        }));

        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST selesai pengiriman cepat (1 tombol, semua truk selesai sekaligus) ───
// Tim lapangan tidak perlu update tiap truk satu per satu
router.post('/:nomor_sj/selesai-cepat', authenticateToken, authorizeRoles('tim_lapangan', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { nomor_sj } = req.params;

        // Validasi: cek SJ ada dan PIC adalah user yg login (kecuali super_admin)
        const [sjRows] = await connection.query(`
            SELECT pg.*, p.metode_bayar, p.status AS status_pesanan
            FROM pengiriman pg JOIN pesanan p ON pg.pesanan_id = p.id
            WHERE pg.nomor_surat_jalan = ?
        `, [nomor_sj]);

        if (sjRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: 'Surat Jalan tidak ditemukan' });
        }
        const sj = sjRows[0];

        if (req.user.role !== 'super_admin' && sj.pic_lapangan !== req.user.username) {
            await connection.rollback();
            return res.status(403).json({ message: 'Akses ditolak: bukan PIC pengiriman ini' });
        }

        // Mark semua truk → selesai_bongkar sekaligus
        await connection.query(`
            UPDATE detail_kendaraan_kirim
            SET status = 'selesai_bongkar',
                selesai_bongkar_pada = CURRENT_TIMESTAMP
            WHERE pesanan_id = ?
        `, [sj.pesanan_id]);

        // Finalisasi pengiriman
        await connection.query(`
            UPDATE pengiriman
            SET selesai_bongkar_pada = CURRENT_TIMESTAMP, selesai_oleh = ?
            WHERE nomor_surat_jalan = ?
        `, [req.user.username, nomor_sj]);

        // Update status kendaraan kembali ke siaga
        await connection.query(`
            UPDATE kendaraan k
            JOIN detail_kendaraan_kirim dk ON k.no_polisi = dk.no_polisi
            SET k.status = 'siaga'
            WHERE dk.pesanan_id = ?
        `, [sj.pesanan_id]);

        // Tentukan status pesanan berikutnya berdasarkan metode bayar
        let statusBerikutnya = '';
        if (sj.metode_bayar === 'tunai') {
            // Tunai: langsung ke menunggu konfirmasi selesai dari admin keuangan
            statusBerikutnya = 'menunggu_konfirmasi_selesai';
        } else {
            // Termin: tunggu pelunasan dari customer
            statusBerikutnya = 'menunggu_pelunasan';
        }

        await connection.query('UPDATE pesanan SET status = ? WHERE id = ?', [statusBerikutnya, sj.pesanan_id]);
        await connection.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [sj.pesanan_id, sj.status_pesanan, statusBerikutnya, req.user.username,
             `Pengiriman selesai (1 tombol) — SJ: ${nomor_sj}`]
        );

        await connection.commit();
        res.json({
            message: 'Pengiriman berhasil diselesaikan',
            status_pesanan: statusBerikutnya,
            nomor_sj,
        });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;

