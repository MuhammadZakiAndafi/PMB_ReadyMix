const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// ── GET semua / search pelanggan ─────────────────────────────────────────────
router.get('/', authenticateToken, authorizeRoles('admin_sales', 'super_admin', 'admin_keuangan', 'owner'), async (req, res) => {
    try {
        const { q, tipe } = req.query;
        let query  = 'SELECT * FROM pelanggan';
        const params = [];
        const conditions = [];

        if (q) {
            conditions.push('(no_hp LIKE ? OR nama LIKE ? OR nama_perusahaan LIKE ?)');
            params.push(`%${q}%`, `%${q}%`, `%${q}%`);
        }
        if (tipe && ['perorangan', 'perusahaan'].includes(tipe)) {
            conditions.push('tipe = ?');
            params.push(tipe);
        }
        if (conditions.length > 0) query += ' WHERE ' + conditions.join(' AND ');
        query += ' ORDER BY dibuat_pada DESC';

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET autocomplete search (untuk form Order Create) ────────────────────────
// Return: id, nama, no_hp, tipe, nama_perusahaan — ringkas untuk dropdown
router.get('/search', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.length < 2) return res.json([]);

        const [rows] = await pool.query(
            `SELECT id, no_hp, nama, tipe, nama_perusahaan, email
             FROM pelanggan
             WHERE no_hp LIKE ? OR nama LIKE ? OR nama_perusahaan LIKE ?
             ORDER BY nama ASC LIMIT 10`,
            [`%${q}%`, `%${q}%`, `%${q}%`]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET detail pelanggan + riwayat pesanan + lokasi ─────────────────────────
router.get('/:id', authenticateToken, authorizeRoles('admin_sales', 'super_admin', 'admin_keuangan', 'owner'), async (req, res) => {
    try {
        const id = req.params.id;
        const [pelRows] = await pool.query('SELECT * FROM pelanggan WHERE id = ?', [id]);
        if (pelRows.length === 0) return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });

        const [lokasi]  = await pool.query('SELECT * FROM lokasi_proyek WHERE pelanggan_id = ? ORDER BY dibuat_pada DESC', [id]);
        const [pesanan] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status, p.volume_m3, p.kode_mutu, p.dibuat_pada,
                   lp.nama_lokasi
            FROM pesanan p
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE p.pelanggan_id = ?
            ORDER BY p.dibuat_pada DESC
        `, [id]);

        res.json({ ...pelRows[0], lokasi, riwayat_pesanan: pesanan });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET rekap transaksi pelanggan (Customer Statement) ───────────────────────
router.get('/:id/rekap', authenticateToken, authorizeRoles('admin_sales', 'super_admin', 'admin_keuangan', 'owner'), async (req, res) => {
    try {
        const id = req.params.id;
        const [pelRows] = await pool.query('SELECT * FROM pelanggan WHERE id = ?', [id]);
        if (pelRows.length === 0) return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });

        // Ambil semua pesanan beserta info pembayaran
        const [pesanan] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status, p.volume_m3, p.kode_mutu,
                   p.harga_snapshot_per_m3, p.perlu_pompa, p.metode_bayar,
                   p.dibuat_pada, p.diperbarui_pada,
                   lp.nama_lokasi,
                   COALESCE(SUM(pb.jumlah), 0) AS total_terbayar
            FROM pesanan p
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            LEFT JOIN invoice inv ON p.id = inv.pesanan_id
            LEFT JOIN pembayaran pb ON inv.nomor_invoice = pb.nomor_invoice AND pb.status = 'disetujui'
            WHERE p.pelanggan_id = ?
            GROUP BY p.id, p.nama_proyek, p.status, p.volume_m3, p.kode_mutu,
                     p.harga_snapshot_per_m3, p.perlu_pompa, p.metode_bayar,
                     p.dibuat_pada, p.diperbarui_pada, lp.nama_lokasi
            ORDER BY p.dibuat_pada DESC
        `, [id]);

        // Ambil parameter biaya pompa
        const [[paramRow]] = await pool.query(
            "SELECT CAST(nilai AS DECIMAL(15,2)) AS biaya FROM parameter_sistem WHERE kunci = 'biaya_pompa'"
        ).catch(() => [[{ biaya: 500000 }]]);
        const biayaPompa = parseFloat(paramRow?.biaya || 500000);

        // Hitung ringkasan
        let total_nilai = 0, total_terbayar = 0, total_volume = 0, total_order = 0, selesai = 0, batal = 0;
        const pesananDetail = pesanan.map(p => {
            const nilaiOrder = (parseFloat(p.volume_m3) * parseFloat(p.harga_snapshot_per_m3 || 0))
                             + (p.perlu_pompa ? biayaPompa : 0);
            const terbayar   = parseFloat(p.total_terbayar);
            const piutang    = Math.max(nilaiOrder - terbayar, 0);
            total_nilai    += nilaiOrder;
            total_terbayar += terbayar;
            total_volume   += parseFloat(p.volume_m3 || 0);
            total_order++;
            if (p.status === 'selesai')    selesai++;
            if (p.status === 'dibatalkan') batal++;
            return { ...p, nilai_order: nilaiOrder, piutang };
        });

        res.json({
            pelanggan: pelRows[0],
            ringkasan: {
                total_order,
                selesai,
                batal,
                aktif: total_order - selesai - batal,
                total_volume,
                total_nilai,
                total_terbayar,
                total_piutang: Math.max(total_nilai - total_terbayar, 0),
            },
            pesanan: pesananDetail,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});


// ── POST buat pelanggan baru ─────────────────────────────────────────────────
// Digunakan saat form Order Create dan pelanggan belum ada di database
router.post('/', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { no_hp, nama, tipe = 'perorangan', nama_perusahaan, email, catatan, npwp, no_kk } = req.body;

        if (!no_hp || !nama) {
            return res.status(400).json({ message: 'No HP dan Nama wajib diisi' });
        }
        if (!['perorangan', 'perusahaan'].includes(tipe)) {
            return res.status(400).json({ message: 'Tipe harus perorangan atau perusahaan' });
        }

        // Cek duplikat
        const [existing] = await pool.query('SELECT id FROM pelanggan WHERE no_hp = ?', [no_hp]);
        if (existing.length > 0) {
            return res.status(409).json({ message: 'No HP sudah terdaftar pada sistem', id: existing[0].id });
        }

        const [result] = await pool.query(
            'INSERT INTO pelanggan (no_hp, tipe, nama, nama_perusahaan, email, catatan, npwp, no_kk) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [no_hp, tipe, nama, nama_perusahaan || null, email || null, catatan || null, npwp || null, no_kk || null]
        );
        res.status(201).json({ message: 'Pelanggan berhasil ditambahkan', id: result.insertId, no_hp });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT update data pelanggan ────────────────────────────────────────────────
router.put('/:id', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { no_hp, nama, tipe, nama_perusahaan, email, no_hp_alternatif, catatan, npwp, no_kk } = req.body;
        await pool.query(
            'UPDATE pelanggan SET no_hp = ?, nama = ?, tipe = ?, nama_perusahaan = ?, email = ?, no_hp_alternatif = ?, catatan = ?, npwp = ?, no_kk = ? WHERE id = ?',
            [no_hp || null, nama, tipe || 'perorangan', nama_perusahaan || null, email || null, no_hp_alternatif || null, catatan || null, npwp || null, no_kk || null, req.params.id]
        );
        res.json({ message: 'Data pelanggan berhasil diperbarui' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
