const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const pdfGenerator = require('../utils/pdfGenerator');

// ── GET semua pembayaran (pending & sudah diproses) ──────────────────────────
router.get('/', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT pb.*, 
                   inv.total_dpp AS dpp, inv.total_ppn AS ppn, inv.grand_total,
                   p.id AS pesanan_id, p.nama_proyek, p.metode_bayar, p.harga_snapshot_per_m3, p.volume_m3,
                   p.perlu_pompa, p.tambahan_obat_liter, p.dp_jumlah,
                   pl.nama AS nama_pelanggan, pl.no_hp AS no_hp_pelanggan
            FROM pembayaran pb
            JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice 
            JOIN pesanan p ON inv.pesanan_id = p.id
            LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
            ORDER BY pb.dibuat_pada ASC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET laporan keuangan per pesanan ─────────────────────────────────────────
router.get('/laporan', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin', 'admin_sales'), async (req, res) => {
    try {
        const { from, to } = req.query;
        let dateFilter = '';
        const params = [];
        if (from) { dateFilter += ' AND p.dibuat_pada >= ?'; params.push(from + ' 00:00:00'); }
        if (to) { dateFilter += ' AND p.dibuat_pada <= ?'; params.push(to + ' 23:59:59'); }

        const [rows] = await pool.query(`
            SELECT
                p.id                                                       AS order_id,
                p.dibuat_pada                                              AS order_date,
                pl.nama                                                    AS customer_name,
                p.nama_proyek                                              AS project_name,
                p.metode_bayar                                             AS payment_method,
                p.status                                                   AS order_status,
                inv.grand_total                                            AS total_price,

                /* DP */
                MAX(CASE WHEN p.metode_bayar = 'termin' THEN p.dp_jumlah END) AS dp_tagihan,
                MAX(CASE WHEN pb.jenis = 'dp' AND pb.status = 'disetujui' THEN pb.jumlah END) AS dp_terbayar,
                MAX(CASE WHEN pb.jenis = 'dp' THEN pb.status END)         AS dp_status,

                /* Tunai (Cash) */
                MAX(CASE WHEN p.metode_bayar = 'tunai' THEN inv.grand_total END) AS cash_tagihan,
                MAX(CASE WHEN pb.jenis = 'tunai' AND pb.status = 'disetujui' THEN pb.jumlah END) AS cash_terbayar,
                MAX(CASE WHEN pb.jenis = 'tunai' THEN pb.status END)      AS cash_status,

                /* Pelunasan */
                MAX(CASE WHEN p.metode_bayar IN ('termin', 'tempo') THEN inv.grand_total - p.dp_jumlah END) AS pelunasan_tagihan,
                MAX(CASE WHEN pb.jenis = 'pelunasan' AND pb.status = 'disetujui' THEN pb.jumlah END) AS pelunasan_terbayar,
                MAX(CASE WHEN pb.jenis = 'pelunasan' THEN pb.status END)  AS pelunasan_status,

                /* Total Masuk */
                COALESCE(SUM(CASE WHEN pb.status = 'disetujui' THEN pb.jumlah ELSE 0 END), 0) AS total_terbayar,

                /* Sisa Piutang */
                inv.sisa_tagihan                                           AS sisa_piutang

            FROM pesanan p
            LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
            LEFT JOIN invoice inv ON inv.pesanan_id = p.id
            LEFT JOIN pembayaran pb ON pb.nomor_invoice = inv.nomor_invoice
            WHERE p.status NOT IN ('menunggu_survei', 'dibatalkan')
            ${dateFilter}
            GROUP BY p.id, p.dibuat_pada, pl.nama, p.nama_proyek, p.metode_bayar, p.status, inv.grand_total, inv.sisa_tagihan
            ORDER BY p.dibuat_pada DESC
        `, params);

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── Helper: generate nomor invoice ──────────────────────────────────────────
async function generateNomorInvoice(jenis) {
    const prefix = jenis === 'pelunasan' ? 'INV-PELUNASAN-' : 'INV-';
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const full = `${prefix}${dateStr}-`;
    const [rows] = await pool.query(
        'SELECT nomor_invoice FROM pembayaran WHERE nomor_invoice LIKE ? ORDER BY nomor_invoice DESC LIMIT 1',
        [full + '%']
    );
    const seq = rows.length > 0 ? parseInt(rows[0].nomor_invoice.split('-').pop()) + 1 : 1;
    return full + seq.toString().padStart(4, '0');
}

// ── PUT setujui pembayaran + generate invoice ────────────────────────────────
router.put('/:id/setujui', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const pembayaranId = req.params.id;

        const [pbRows] = await connection.query('SELECT pb.*, inv.pesanan_id FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice WHERE pb.nomor_kwitansi = ?', [pembayaranId]);
        if (pbRows.length === 0) throw new Error('Pembayaran tidak ditemukan');
        const pb = pbRows[0];
        if (pb.status !== 'menunggu_review') throw new Error('Pembayaran sudah diproses sebelumnya');

        const pesananId = pb.pesanan_id;
        const [pesananRows] = await connection.query(`
            SELECT p.*, pl.nama AS nama_pelanggan, pl.no_hp,
                   lp.nama_lokasi, lp.alamat_lengkap
            FROM pesanan p
            LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE p.id = ?
        `, [pesananId]);
        const pesanan = pesananRows[0];

        // Ambil data invoice untuk update sisa tagihan
        const [invRows] = await connection.query('SELECT sisa_tagihan FROM invoice WHERE nomor_invoice = ?', [pb.nomor_invoice]);
        if (invRows.length === 0) throw new Error('Invoice tidak ditemukan untuk pembayaran ini');
        const inv = invRows[0];

        // Update status pembayaran → disetujui
        await connection.query(
            'UPDATE pembayaran SET status = ?, diverifikasi_oleh = ?, diverifikasi_pada = CURRENT_TIMESTAMP WHERE nomor_kwitansi = ?',
            ['disetujui', req.user.username || null, pembayaranId]
        );

        // Update sisa_tagihan dan status_pembayaran di invoice
        const sisaBaru = parseFloat(inv.sisa_tagihan) - parseFloat(pb.jumlah);
        const invoiceStatus = sisaBaru <= 0 ? 'lunas' : 'sebagian';
        await connection.query(
            'UPDATE invoice SET sisa_tagihan = ?, status_pembayaran = ? WHERE nomor_invoice = ?',
            [Math.max(0, sisaBaru), invoiceStatus, pb.nomor_invoice]
        );

        // Tentukan status pesanan berikutnya
        let newStatus = '';
        if (pb.jenis === 'pelunasan' || pb.jenis === 'tunai') {
            newStatus = 'menunggu_konfirmasi_selesai';
        } else {
            // dp -> antrian produksi
            newStatus = 'antrian_produksi';
        }

        await connection.query("UPDATE pesanan SET status = ? WHERE id = ?", [newStatus, pesananId]);
        await connection.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [pesananId, pesanan.status, newStatus, req.user.username || null, `Pembayaran ${pb.jenis} disetujui — ${pb.nomor_invoice}`]
        );

        await connection.commit();
        res.json({ message: 'Pembayaran disetujui.', nomor_invoice: pb.nomor_invoice, status_baru: newStatus });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT tolak pembayaran ─────────────────────────────────────────────────────
router.put('/:id/tolak', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    try {
        const { catatan } = req.body;
        if (!catatan) return res.status(400).json({ message: 'Catatan penolakan wajib diisi' });

        const [pbRows] = await pool.query('SELECT pb.*, inv.pesanan_id FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice WHERE pb.nomor_kwitansi = ?', [req.params.id]);
        if (pbRows.length === 0) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
        const pb = pbRows[0];
        if (pb.status !== 'menunggu_review') return res.status(400).json({ message: 'Pembayaran sudah diproses' });

        const [pesananRows] = await pool.query('SELECT status FROM pesanan WHERE id = ?', [pb.pesanan_id]);
        const pesanan = pesananRows[0];

        await pool.query(
            'UPDATE pembayaran SET status = ?, diverifikasi_oleh = ?, diverifikasi_pada = CURRENT_TIMESTAMP, catatan_verifikator = ? WHERE nomor_kwitansi = ?',
            ['ditolak', req.user.username || null, catatan, req.params.id]
        );

        // Kembalikan ke status menunggu pembayaran yang sesuai
        const rollbackStatus = pb.jenis === 'pelunasan' ? 'menunggu_pelunasan' : 'menunggu_pembayaran';
        await pool.query("UPDATE pesanan SET status = ? WHERE id = ?", [rollbackStatus, pb.pesanan_id]);
        await pool.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [pb.pesanan_id, pesanan.status, rollbackStatus, req.user.username || null, `Pembayaran ditolak: ${catatan}`]
        );

        res.json({ message: 'Pembayaran ditolak', status_baru: rollbackStatus });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});


// -- PUT konfirmasi akhir selesai (Admin Keuangan) ----------------------------
// Digunakan untuk pesanan tunai MAUPUN termin setelah pengiriman selesai/pelunasan disetujui
router.put('/konfirmasi-selesai/:pesanan_id', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    try {
        const { pesanan_id } = req.params;
        const { catatan } = req.body || {};
        const [rows] = await pool.query('SELECT id, status, metode_bayar FROM pesanan WHERE id = ?', [pesanan_id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        if (rows[0].status !== 'menunggu_konfirmasi_selesai')
            return res.status(400).json({ message: `Status "${rows[0].status}" tidak valid untuk dikonfirmasi selesai. Harus 'menunggu_konfirmasi_selesai'` });

        await pool.query("UPDATE pesanan SET status = 'selesai' WHERE id = ?", [pesanan_id]);
        
        const operatorName = req.user?.username || req.user?.id || 'system';
        await pool.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [pesanan_id, 'menunggu_konfirmasi_selesai', 'selesai', operatorName,
             catatan || `Dikonfirmasi selesai oleh keuangan (${rows[0].metode_bayar})`]
        );
        res.json({ message: 'Pesanan berhasil dikonfirmasi selesai' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});
module.exports = router;


