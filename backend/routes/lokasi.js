const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// ── GET lokasi milik pelanggan ───────────────────────────────────────────────
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { pelanggan_id } = req.query;
        if (!pelanggan_id) return res.status(400).json({ message: 'Query ?pelanggan_id= wajib diisi' });

        const [rows] = await pool.query(
            'SELECT * FROM lokasi_proyek WHERE pelanggan_id = ? ORDER BY dibuat_pada DESC',
            [pelanggan_id]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST tambah lokasi baru untuk pelanggan ──────────────────────────────────
router.post('/', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { pelanggan_id, nama_lokasi, alamat_lengkap, latitude, longitude, jarak_km } = req.body;

        if (!pelanggan_id || !nama_lokasi || !alamat_lengkap)
            return res.status(400).json({ message: 'pelanggan_id, nama_lokasi, alamat_lengkap wajib diisi' });

        const [result] = await pool.query(
            'INSERT INTO lokasi_proyek (pelanggan_id, nama_lokasi, alamat_lengkap, latitude, longitude, jarak_km) VALUES (?, ?, ?, ?, ?, ?)',
            [pelanggan_id, nama_lokasi, alamat_lengkap, latitude || null, longitude || null, jarak_km || 0]
        );
        res.status(201).json({ message: 'Lokasi berhasil disimpan', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});


// ── PUT update lokasi ────────────────────────────────────────────────────────
router.put('/:id', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { nama_lokasi, alamat_lengkap, latitude, longitude, jarak_km } = req.body;
        await pool.query(
            'UPDATE lokasi_proyek SET nama_lokasi = ?, alamat_lengkap = ?, latitude = ?, longitude = ?, jarak_km = ? WHERE id = ?',
            [nama_lokasi, alamat_lengkap, latitude || null, longitude || null, jarak_km || 0, req.params.id]
        );
        res.json({ message: 'Lokasi berhasil diperbarui' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── DELETE lokasi (hanya jika tidak ada pesanan aktif yang merujuk) ──────────
router.delete('/:id', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const [pesananRows] = await pool.query(
            "SELECT COUNT(*) AS cnt FROM pesanan WHERE lokasi_id = ? AND status NOT IN ('selesai','dibatalkan')",
            [req.params.id]
        );
        if (pesananRows[0].cnt > 0)
            return res.status(400).json({ message: 'Lokasi tidak dapat dihapus karena masih ada pesanan aktif yang menggunakannya' });

        await pool.query('DELETE FROM lokasi_proyek WHERE id = ?', [req.params.id]);
        res.json({ message: 'Lokasi berhasil dihapus' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
