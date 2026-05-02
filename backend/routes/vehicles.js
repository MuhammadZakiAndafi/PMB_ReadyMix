const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// GET all vehicles - return all with type mixer/pompa
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM kendaraan ORDER BY jenis, no_polisi');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// GET semua pengguna tim_lapangan (untuk pilih PIC)
router.get('/pic-lapangan', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT username, nama_lengkap, no_hp FROM pengguna WHERE peran = 'tim_lapangan' AND aktif = TRUE ORDER BY nama_lengkap"
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// POST kendaraan baru
router.post('/', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    try {
        const { no_polisi, jenis, kapasitas_m3, nama_pengemudi, no_hp_pengemudi } = req.body;
        if (!no_polisi || !jenis) return res.status(400).json({ message: 'no_polisi dan jenis wajib diisi' });

        await pool.query(
            'INSERT INTO kendaraan (no_polisi, jenis, kapasitas_m3, nama_pengemudi, no_hp_pengemudi) VALUES (?, ?, ?, ?, ?)',
            [no_polisi.toUpperCase(), jenis, kapasitas_m3 || 0, nama_pengemudi || null, no_hp_pengemudi || null]
        );
        res.status(201).json({ message: 'Kendaraan berhasil ditambahkan', no_polisi });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'No polisi sudah terdaftar' });
        res.status(500).json({ message: 'Server error' });
    }
});

// PUT update status kendaraan
router.put('/:no_polisi/status', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    try {
        const { status } = req.body; // 'siaga' | 'bertugas' | 'servis'
        await pool.query('UPDATE kendaraan SET status = ? WHERE no_polisi = ?', [status, req.params.no_polisi]);
        res.json({ message: 'Status kendaraan diperbarui' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// PUT update data kendaraan
router.put('/:no_polisi', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    try {
        const { kapasitas_m3, nama_pengemudi, no_hp_pengemudi } = req.body;
        await pool.query(
            'UPDATE kendaraan SET kapasitas_m3 = ?, nama_pengemudi = ?, no_hp_pengemudi = ? WHERE no_polisi = ?',
            [kapasitas_m3, nama_pengemudi || null, no_hp_pengemudi || null, req.params.no_polisi]
        );
        res.json({ message: 'Data kendaraan diperbarui' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
