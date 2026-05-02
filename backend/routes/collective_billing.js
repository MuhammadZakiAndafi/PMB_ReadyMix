const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const uploadMiddleware = require('../middleware/upload');
async function logStatus(pesananId, dari, ke, oleh, keterangan = null) {
    if (dari === ke) return;
    await pool.query(
        'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
        [pesananId, dari, ke, oleh, keterangan]
    );
}

// ── GET semua tagihan kolektif ───────────────────────────────────────────────
router.get('/', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin', 'owner', 'admin_sales'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT tk.*, pl.nama AS nama_pelanggan, pl.nama_perusahaan, lp.nama_lokasi
            FROM tagihan_kolektif tk
            LEFT JOIN pelanggan pl ON tk.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON tk.lokasi_id = lp.id
            ORDER BY tk.dibuat_pada DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET pesanan yang siap ditagihkan secara kolektif ──────────────────────────
router.get('/available-orders', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.volume_m3, p.harga_snapshot_per_m3, p.dpp, p.ppn, p.dp_jumlah, p.status, p.dibuat_pada, p.pelanggan_id, p.lokasi_id, p.metode_bayar,
                   pl.nama AS nama_pelanggan, pl.nama_perusahaan, inv.nomor_invoice, inv.grand_total, inv.sisa_tagihan
            FROM pesanan p
            LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
            JOIN invoice inv ON inv.pesanan_id = p.id
            WHERE p.status = 'menunggu_pelunasan' AND inv.nomor_kolektif IS NULL AND p.metode_bayar IN ('tempo', 'termin')
            ORDER BY p.dibuat_pada ASC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET detail tagihan kolektif beserta pesanan di dalamnya ──────────────────
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT tk.*, pl.nama AS nama_pelanggan, pl.nama_perusahaan, lp.nama_lokasi
            FROM tagihan_kolektif tk
            LEFT JOIN pelanggan pl ON tk.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON tk.lokasi_id = lp.id
            WHERE tk.nomor_kolektif = ?
        `, [req.params.id]);

        if (rows.length === 0) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
        const tagihan = rows[0];

        const [pesanan] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.volume_m3, p.harga_snapshot_per_m3, p.dpp, p.ppn, p.dp_jumlah, p.status, p.dibuat_pada
            FROM pesanan p
            JOIN invoice inv ON inv.pesanan_id = p.id
            WHERE inv.nomor_kolektif = ?
        `, [req.params.id]);

        res.json({ ...tagihan, pesanan });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST buat tagihan kolektif baru ──────────────────────────────────────────
router.post('/', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { pelanggan_id, lokasi_id, periode_bulan, pesanan_ids, catatan } = req.body;

        if (!pelanggan_id || !lokasi_id || !periode_bulan || !pesanan_ids || pesanan_ids.length === 0) {
            throw new Error('Data tidak lengkap');
        }

        // Ambil data pesanan untuk menghitung total
        const [orders] = await connection.query(
            'SELECT p.id, p.dpp, p.ppn, p.dp_jumlah, p.status, inv.nomor_kolektif, inv.nomor_invoice FROM pesanan p JOIN invoice inv ON inv.pesanan_id = p.id WHERE p.id IN (?)',
            [pesanan_ids]
        );

        let total_dpp = 0;
        let total_ppn = 0;
        let grand_total = 0;

        for (const order of orders) {
            if (order.status !== 'menunggu_pelunasan') {
                throw new Error(`Order ${order.id} belum selesai pengiriman (status: ${order.status})`);
            }
            if (order.nomor_kolektif) {
                throw new Error(`Order ${order.id} sudah masuk ke tagihan kolektif lain`);
            }
            
            // Sisa tagihan per invoice (3NF)
            const [invRow] = await connection.query('SELECT sisa_tagihan, total_dpp, total_ppn FROM invoice WHERE nomor_invoice = ?', [order.nomor_invoice]);
            const sisaTagihan = parseFloat(invRow[0].sisa_tagihan || 0);
            
            grand_total += sisaTagihan;
            // Rekap DPP dan PPN proporsional jika perlu, tapi sementara kita simpan total sisa saja.
            // Agar mempermudah, kita asumsikan total_dpp dan total_ppn di tagihan_kolektif adalah akumulasi sisa.
            total_dpp += parseFloat(invRow[0].total_dpp || 0);
            total_ppn += parseFloat(invRow[0].total_ppn || 0);
        }

        // Generate Nomor Invoice: INV-KOL-YYYYMMDD-Random
        const dateStr = new Date().toISOString().slice(0,10).replace(/-/g, '');
        const randomStr = Math.floor(100 + Math.random() * 900);
        const nomor_kolektif = `INV-KOL-${dateStr}-${randomStr}`;

        await connection.query(`
            INSERT INTO tagihan_kolektif (nomor_kolektif, pelanggan_id, lokasi_id, periode_bulan, total_dpp, total_ppn, grand_total, catatan, dibuat_oleh)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [nomor_kolektif, pelanggan_id, lokasi_id, periode_bulan, total_dpp, total_ppn, grand_total, catatan || null, req.user.username]);

        const tagihanId = nomor_kolektif;

        // Update pesanan
        await connection.query('UPDATE invoice SET nomor_kolektif = ? WHERE pesanan_id IN (?)', [tagihanId, pesanan_ids]);

        await connection.commit();
        res.status(201).json({ message: 'Tagihan kolektif berhasil dibuat', id: tagihanId });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT bayar tagihan kolektif (Klien / Pelanggan) ───────────────────────────
router.put('/:id/bayar', authenticateToken, uploadMiddleware.single('bukti_bayar'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'Bukti pembayaran wajib diunggah' });
        const filePath = `/uploads/${req.file.filename}`;

        const [rows] = await pool.query('SELECT status FROM tagihan_kolektif WHERE nomor_kolektif = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });

        await pool.query(
            "UPDATE tagihan_kolektif SET file_bukti_bayar = ?, status = 'review_pembayaran' WHERE nomor_kolektif = ?",
            [filePath, req.params.id]
        );

        res.json({ message: 'Bukti pembayaran berhasil diunggah' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT bayar tagihan kolektif PUBLIK (Dari Tracking Portal) ─────────────────
router.put('/publik/:id/bayar', uploadMiddleware.single('bukti_bayar'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'Bukti pembayaran wajib diunggah' });
        const filePath = `/uploads/${req.file.filename}`;

        const [rows] = await pool.query('SELECT status FROM tagihan_kolektif WHERE nomor_kolektif = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });

        await pool.query(
            "UPDATE tagihan_kolektif SET file_bukti_bayar = ?, status = 'review_pembayaran' WHERE nomor_kolektif = ?",
            [filePath, req.params.id]
        );

        res.json({ message: 'Bukti pembayaran berhasil diunggah' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT approve pembayaran tagihan kolektif (Admin Keuangan) ─────────────────
router.put('/:id/approve', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [rows] = await connection.query('SELECT status, file_bukti_bayar FROM tagihan_kolektif WHERE nomor_kolektif = ? FOR UPDATE', [req.params.id]);
        if (rows.length === 0) throw new Error('Tagihan tidak ditemukan');
        if (rows[0].status === 'lunas') throw new Error('Tagihan sudah lunas');

        // Update tagihan menjadi lunas
        await connection.query("UPDATE tagihan_kolektif SET status = 'lunas' WHERE nomor_kolektif = ?", [req.params.id]);

        // Ambil semua pesanan dan ubah statusnya menjadi selesai
        const [orders] = await connection.query('SELECT p.id, p.dpp, p.ppn, p.dp_jumlah, inv.nomor_invoice FROM pesanan p JOIN invoice inv ON p.id = inv.pesanan_id WHERE inv.nomor_kolektif = ?', [req.params.id]);
        
        for (const order of orders) {
            await connection.query("UPDATE pesanan SET status = 'selesai' WHERE id = ?", [order.id]);
            await connection.query(
                'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
                [order.id, 'menunggu_pelunasan', 'selesai', req.user.username, `Pelunasan via Tagihan Kolektif ${req.params.id}`]
            );
            
            // Ambil sisa tagihan dari invoice
            const [invRows] = await connection.query('SELECT sisa_tagihan FROM invoice WHERE nomor_invoice = ?', [order.nomor_invoice]);
            const sisaTagihan = parseFloat(invRows[0]?.sisa_tagihan || 0);

            // Update invoice menjadi lunas
            await connection.query(
                'UPDATE invoice SET sisa_tagihan = 0, status_pembayaran = "lunas" WHERE nomor_invoice = ?',
                [order.nomor_invoice]
            );
            
            // Catat kwitansi pelunasan di tabel pembayaran per pesanan agar sinkron secara historis dan laporan tidak piutang
            await connection.query(`
                INSERT INTO pembayaran (nomor_kwitansi, nomor_invoice, jenis, jumlah, file_bukti, status, diverifikasi_oleh, diverifikasi_pada)
                VALUES (?, ?, 'pelunasan', ?, ?, 'disetujui', ?, CURRENT_TIMESTAMP)
            `, [`PAY-KOL-${Date.now()}-${order.id.slice(-4)}`, order.nomor_invoice, sisaTagihan, rows[0].file_bukti_bayar || '', req.user.username || null]);
        }

        await connection.commit();
        res.json({ message: 'Pembayaran tagihan kolektif berhasil disetujui. Semua order terkait telah berstatus Selesai.' });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT batal tagihan kolektif ───────────────────────────────────────────────
router.put('/:id/batal', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        await connection.query("UPDATE tagihan_kolektif SET status = 'dibatalkan' WHERE nomor_kolektif = ?", [req.params.id]);
        
        // Lepaskan semua pesanan agar kembali ke status menunggu pelunasan
        await connection.query('UPDATE invoice SET nomor_kolektif = NULL WHERE nomor_kolektif = ?', [req.params.id]);

        await connection.commit();
        res.json({ message: 'Tagihan kolektif dibatalkan. Pesanan telah dilepaskan.' });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;
