const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Hanya untuk pelanggan
router.use(authenticateToken);
router.use(authorizeRoles('customer'));

// GET Profil Pelanggan & Dashboard Summary
router.get('/dashboard', async (req, res) => {
    try {
        const pelangganId = req.user.id;

        const [orders] = await pool.query(`
            SELECT p.id, p.status, p.dpp, p.ppn, p.dp_jumlah, p.dibuat_pada, 
                   lp.nama_lokasi, p.kode_mutu, p.volume_m3
            FROM pesanan p
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE p.pelanggan_id = ?
            ORDER BY p.dibuat_pada DESC
            LIMIT 5
        `, [pelangganId]);

        const [invoices] = await pool.query(`
            SELECT id, nomor_invoice, periode_bulan, grand_total, status, dibuat_pada
            FROM tagihan_kolektif
            WHERE pelanggan_id = ?
            ORDER BY dibuat_pada DESC
            LIMIT 5
        `, [pelangganId]);

        res.json({ recentOrders: orders, recentInvoices: invoices });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET Semua Pesanan (Tracking)
router.get('/orders', async (req, res) => {
    try {
        const [orders] = await pool.query(`
            SELECT p.*, lp.nama_lokasi, lp.alamat_lengkap
            FROM pesanan p
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE p.pelanggan_id = ?
            ORDER BY p.dibuat_pada DESC
        `, [req.user.id]);
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET Semua Tagihan Kolektif
router.get('/invoices', async (req, res) => {
    try {
        const [invoices] = await pool.query(`
            SELECT tk.*, lp.nama_lokasi
            FROM tagihan_kolektif tk
            LEFT JOIN lokasi_proyek lp ON tk.lokasi_id = lp.id
            WHERE tk.pelanggan_id = ?
            ORDER BY tk.dibuat_pada DESC
        `, [req.user.id]);
        res.json(invoices);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
