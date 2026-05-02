const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const bcrypt  = require('bcryptjs');

const authOwner  = authorizeRoles('super_admin');
const authParams = authorizeRoles('admin_keuangan', 'super_admin');
const authGrades = authorizeRoles('admin_sales', 'super_admin');

// ── GET daftar tim lapangan (untuk dropdown assign survei) ───────────────────
router.get('/tim-lapangan', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT username, nama_lengkap FROM pengguna WHERE peran IN ('tim_lapangan', 'lapangan') AND aktif = TRUE ORDER BY nama_lengkap ASC"
        );
        res.json(rows);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

// ── PENGGUNA ─────────────────────────────────────────────────────────────────

router.get('/pengguna', authenticateToken, authOwner, async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT username, nama_lengkap, peran, no_hp, aktif, login_terakhir, dibuat_pada FROM pengguna ORDER BY peran, nama_lengkap'
        );
        res.json(rows);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

router.post('/pengguna', authenticateToken, authOwner, async (req, res) => {
    try {
        const { username, password, peran, nama_lengkap, no_hp } = req.body;
        if (!username || !password || !peran || !nama_lengkap)
            return res.status(400).json({ message: 'username, password, peran, nama_lengkap wajib diisi' });

        const hash = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO pengguna (username, password_hash, peran, nama_lengkap, no_hp) VALUES (?, ?, ?, ?, ?)',
            [username, hash, peran, nama_lengkap, no_hp || null]
        );
        res.status(201).json({ message: 'Pengguna berhasil ditambahkan' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Username sudah digunakan' });
        res.status(500).json({ message: 'Server error' });
    }
});

router.put('/pengguna/:username/status', authenticateToken, authOwner, async (req, res) => {
    try {
        const { aktif } = req.body;
        await pool.query('UPDATE pengguna SET aktif = ? WHERE username = ?', [aktif, req.params.username]);
        res.json({ message: `Status pengguna diubah` });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

router.put('/pengguna/:username/reset-password', authenticateToken, authOwner, async (req, res) => {
    try {
        const { password_baru } = req.body;
        if (!password_baru) return res.status(400).json({ message: 'password_baru wajib diisi' });
        const hash = await bcrypt.hash(password_baru, 10);
        await pool.query('UPDATE pengguna SET password_hash = ? WHERE username = ?', [hash, req.params.username]);
        res.json({ message: 'Password berhasil direset' });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

// ── MUTU BETON ───────────────────────────────────────────────────────────────

router.get('/mutu-beton', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM mutu_beton ORDER BY harga_per_m3 ASC');
        res.json(rows);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

router.post('/mutu-beton', authenticateToken, authGrades, async (req, res) => {
    try {
        const { kode, harga_per_m3, deskripsi, resep_semen_kg, resep_pasir_kg, resep_split_kg, resep_obat_liter, resep_air_liter } = req.body;
        if (!kode || !harga_per_m3) return res.status(400).json({ message: 'kode dan harga_per_m3 wajib diisi' });
        await pool.query(
            'INSERT INTO mutu_beton (kode, harga_per_m3, deskripsi, resep_semen_kg, resep_pasir_kg, resep_split_kg, resep_obat_liter, resep_air_liter) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [kode, harga_per_m3, deskripsi || null, resep_semen_kg || 0, resep_pasir_kg || 0, resep_split_kg || 0, resep_obat_liter || 0, resep_air_liter || 0]
        );
        res.status(201).json({ message: 'Mutu beton berhasil ditambahkan' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Kode mutu sudah terdaftar' });
        res.status(500).json({ message: 'Server error' });
    }
});

router.put('/mutu-beton/:kode', authenticateToken, authGrades, async (req, res) => {
    try {
        const { harga_per_m3, deskripsi, resep_semen_kg, resep_pasir_kg, resep_split_kg, resep_obat_liter, resep_air_liter, aktif } = req.body;

        // Log perubahan harga
        const [old] = await pool.query('SELECT harga_per_m3 FROM mutu_beton WHERE kode = ?', [req.params.kode]);
        if (old.length > 0 && parseFloat(old[0].harga_per_m3) !== parseFloat(harga_per_m3)) {
            await pool.query(
                'INSERT INTO log_harga_mutu (kode_mutu, harga_lama, harga_baru, diubah_oleh) VALUES (?, ?, ?, ?)',
                [req.params.kode, old[0].harga_per_m3, harga_per_m3, req.user.username]
            );
        }

        await pool.query(
            'UPDATE mutu_beton SET harga_per_m3 = ?, deskripsi = ?, resep_semen_kg = ?, resep_pasir_kg = ?, resep_split_kg = ?, resep_obat_liter = ?, resep_air_liter = ?, aktif = ? WHERE kode = ?',
            [harga_per_m3, deskripsi || null, resep_semen_kg || 0, resep_pasir_kg || 0, resep_split_kg || 0, resep_obat_liter || 0, resep_air_liter || 0, aktif !== undefined ? aktif : true, req.params.kode]
        );
        res.json({ message: 'Mutu beton berhasil diperbarui' });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

// ── PARAMETER SISTEM ─────────────────────────────────────────────────────────

router.get('/parameter', authenticateToken, authParams, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM parameter_sistem');
        res.json(rows);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

router.put('/parameter/:kunci', authenticateToken, authParams, async (req, res) => {
    try {
        const { nilai } = req.body;
        await pool.query('UPDATE parameter_sistem SET nilai = ? WHERE kunci = ?', [nilai, req.params.kunci]);
        res.json({ message: 'Parameter berhasil diperbarui' });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
});

// ── LAPORAN ───────────────────────────────────────────────────────────────────

router.get('/laporan/penjualan', authenticateToken, authOwner, async (req, res) => {
    try {
        const { dari, sampai } = req.query;
        let query = `
            SELECT p.id, p.dibuat_pada, p.nama_proyek, p.kode_mutu, p.volume_m3,
                   p.harga_snapshot_per_m3, p.dp_jumlah, p.status, p.pelanggan_id,
                   p.dpp, p.ppn, p.metode_bayar,
                   pl.nama AS nama_pelanggan, pl.nama_perusahaan,
                   lp.nama_lokasi,
                   (SELECT SUM(pb.jumlah) FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice WHERE inv.pesanan_id = p.id AND pb.status = 'disetujui') AS total_terbayar
            FROM pesanan p
            LEFT JOIN pelanggan    pl ON p.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id      = lp.id
            WHERE 1=1
        `;
        const params = [];
        if (dari)   { query += ' AND p.dibuat_pada >= ?'; params.push(dari + ' 00:00:00'); }
        if (sampai) { query += ' AND p.dibuat_pada <= ?'; params.push(sampai + ' 23:59:59'); }
        query += ' ORDER BY p.dibuat_pada DESC';

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

router.get('/laporan/stok', authenticateToken, authOwner, async (req, res) => {
    try {
        const [bahan] = await pool.query('SELECT * FROM bahan_baku ORDER BY nama');
        const [mutasi] = await pool.query(`
            SELECT ms.*, pg.nama_lengkap AS nama_pencatat
            FROM mutasi_stok ms
            LEFT JOIN pengguna pg ON ms.dicatat_oleh = pg.username
            ORDER BY ms.dibuat_pada DESC LIMIT 100
        `);
        res.json({ bahan, mutasi });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
