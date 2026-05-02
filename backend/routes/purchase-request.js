const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// ── Helper: generate nomor pengajuan ────────────────────────────────────────
async function generateNomorPR() {
    const date   = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `SR-${date}-`;
    const [rows] = await pool.query(
        'SELECT nomor_pengajuan FROM pengajuan_stok WHERE nomor_pengajuan LIKE ? ORDER BY nomor_pengajuan DESC LIMIT 1',
        [prefix + '%']
    );
    const seq = rows.length > 0 ? parseInt(rows[0].nomor_pengajuan.split('-').pop()) + 1 : 1;
    return prefix + seq.toString().padStart(4, '0');
}

// ── GET semua pengajuan ──────────────────────────────────────────────────────
router.get('/', authenticateToken, authorizeRoles('admin_keuangan', 'tim_produksi', 'super_admin'), async (req, res) => {
    try {
        const [pengajuan] = await pool.query(`
            SELECT ps.*, pg.nama_lengkap AS nama_pengaju
            FROM pengajuan_stok ps
            LEFT JOIN pengguna pg ON ps.diajukan_oleh = pg.username
            ORDER BY ps.dibuat_pada DESC
        `);

        // Ambil items per pengajuan
        const result = await Promise.all(pengajuan.map(async (p) => {
            const [items] = await pool.query(
                'SELECT * FROM item_pengajuan_stok WHERE nomor_pengajuan = ?',
                [p.nomor_pengajuan]
            );
            return { ...p, items };
        }));

        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST buat pengajuan baru (multi-item) ────────────────────────────────────
// Body: { items: [{ nama_bahan, qty_diajukan, alasan }, ...] }
router.post('/', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0)
        return res.status(400).json({ message: 'items (array bahan) wajib diisi' });

    // Validasi tiap item
    for (const item of items) {
        if (!item.nama_bahan || !item.qty_diajukan || parseFloat(item.qty_diajukan) <= 0)
            return res.status(400).json({ message: `nama_bahan dan qty_diajukan wajib diisi untuk semua item` });
    }

    try {
        const nomorPengajuan = await generateNomorPR();

        await pool.query(
            'INSERT INTO pengajuan_stok (nomor_pengajuan, diajukan_oleh) VALUES (?, ?)',
            [nomorPengajuan, req.user.username]
        );

        for (const item of items) {
            await pool.query(
                'INSERT INTO item_pengajuan_stok (nomor_pengajuan, nama_bahan, qty_diajukan, alasan) VALUES (?, ?, ?, ?)',
                [nomorPengajuan, item.nama_bahan, parseFloat(item.qty_diajukan), item.alasan || null]
            );
        }

        res.status(201).json({ message: 'Pengajuan stok berhasil dikirim', nomor_pengajuan: nomorPengajuan });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT setujui pengajuan + catat pembelian (Admin Keuangan) ─────────────────
// Body: { pembelian: [{ nama_bahan, qty_dibeli, total_biaya, catatan }] }
router.put('/:nomor/setujui', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const nomor = req.params.nomor;
        const { pembelian } = req.body;

        const [prRows] = await connection.query('SELECT * FROM pengajuan_stok WHERE nomor_pengajuan = ?', [nomor]);
        if (prRows.length === 0) throw new Error('Pengajuan tidak ditemukan');
        if (prRows[0].status !== 'menunggu') throw new Error(`Status "${prRows[0].status}" — tidak bisa disetujui`);

        if (!pembelian || !Array.isArray(pembelian) || pembelian.length === 0)
            throw new Error('Data pembelian wajib diisi saat menyetujui');

        // Update status pengajuan
        await connection.query(
            "UPDATE pengajuan_stok SET status = 'disetujui' WHERE nomor_pengajuan = ?",
            [nomor]
        );

        // Catat pembelian per bahan
        for (const beli of pembelian) {
            if (!beli.nama_bahan || !beli.qty_dibeli || !beli.total_biaya)
                throw new Error('Setiap item pembelian harus ada nama_bahan, qty_dibeli, total_biaya');

            await connection.query(
                'INSERT INTO pembelian_stok (nomor_pengajuan, nama_bahan, qty_dibeli, total_biaya, tanggal_beli, catatan, dibuat_oleh) VALUES (?, ?, ?, ?, CURDATE(), ?, ?)',
                [nomor, beli.nama_bahan, beli.qty_dibeli, beli.total_biaya, beli.catatan || null, req.user.username]
            );

            // Update qty_dibeli di item_pengajuan_stok
            await connection.query(
                'UPDATE item_pengajuan_stok SET qty_dibeli = qty_dibeli + ? WHERE nomor_pengajuan = ? AND nama_bahan = ?',
                [beli.qty_dibeli, nomor, beli.nama_bahan]
            );
        }

        // Ubah status ke menunggu_tiba
        await connection.query(
            "UPDATE pengajuan_stok SET status = 'menunggu_tiba' WHERE nomor_pengajuan = ?",
            [nomor]
        );

        await connection.commit();
        res.json({ message: 'Pengajuan disetujui dan pembelian dicatat' });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT tolak pengajuan ──────────────────────────────────────────────────────
router.put('/:nomor/tolak', authenticateToken, authorizeRoles('admin_keuangan', 'super_admin'), async (req, res) => {
    try {
        const { alasan_tolak } = req.body;
        if (!alasan_tolak) return res.status(400).json({ message: 'Alasan tolak wajib diisi' });

        const [rows] = await pool.query('SELECT status FROM pengajuan_stok WHERE nomor_pengajuan = ?', [req.params.nomor]);
        if (rows.length === 0) return res.status(404).json({ message: 'Pengajuan tidak ditemukan' });
        if (rows[0].status !== 'menunggu') return res.status(400).json({ message: 'Hanya pengajuan berstatus menunggu yang bisa ditolak' });

        await pool.query(
            "UPDATE pengajuan_stok SET status = 'ditolak', alasan_tolak = ? WHERE nomor_pengajuan = ?",
            [alasan_tolak, req.params.nomor]
        );
        res.json({ message: 'Pengajuan ditolak' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST konfirmasi terima barang (Tim Produksi) ─────────────────────────────
// Body: { pembelian_stok_id, qty_diterima, catatan }
router.post('/terima', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { pembelian_stok_id, nomor_pengajuan, nama_bahan, qty_diterima, catatan } = req.body;

        if (!qty_diterima || parseFloat(qty_diterima) <= 0)
            throw new Error('qty_diterima wajib diisi dan > 0');

        let beliRows;
        if (pembelian_stok_id) {
            [beliRows] = await connection.query('SELECT * FROM pembelian_stok WHERE id = ?', [pembelian_stok_id]);
        } else if (nomor_pengajuan && nama_bahan) {
            [beliRows] = await connection.query('SELECT * FROM pembelian_stok WHERE nomor_pengajuan = ? AND nama_bahan = ? LIMIT 1', [nomor_pengajuan, nama_bahan]);
        } else {
            throw new Error('Harap kirim pembelian_stok_id ATAU nomor_pengajuan + nama_bahan');
        }

        if (beliRows.length === 0) throw new Error('Data pembelian tidak ditemukan');
        const beli = beliRows[0];
        const actualPbId = beli.id;

        // Validasi status pengajuan harus menunggu_tiba
        if (beli.nomor_pengajuan) {
            const [prCheck] = await connection.query('SELECT status FROM pengajuan_stok WHERE nomor_pengajuan = ?', [beli.nomor_pengajuan]);
            if (prCheck.length > 0 && !['menunggu_tiba', 'selesai'].includes(prCheck[0].status))
                throw new Error(`Pengajuan stok status "${prCheck[0].status}" belum bisa dikonfirmasi penerimaan`);
        }

        const qtyTerima = parseFloat(qty_diterima);
        if (qtyTerima > parseFloat(beli.qty_dibeli))
            throw new Error(`qty_diterima (${qtyTerima}) tidak boleh melebihi qty_dibeli (${beli.qty_dibeli})`);

        // Catat penerimaan
        await connection.query(
            'INSERT INTO penerimaan_stok (pembelian_stok_id, qty_diterima, tanggal_terima, catatan, diterima_oleh) VALUES (?, ?, CURDATE(), ?, ?)',
            [actualPbId, qtyTerima, catatan || null, req.user.username]
        );

        // Tambah stok bahan_baku
        await connection.query(
            'UPDATE bahan_baku SET stok_saat_ini = stok_saat_ini + ? WHERE nama = ?',
            [qtyTerima, beli.nama_bahan]
        );

        // Log mutasi stok
        await connection.query(
            'INSERT INTO mutasi_stok (nama_bahan, jenis_mutasi, jumlah, referensi_tipe, referensi_id, dicatat_oleh) VALUES (?, ?, ?, ?, ?, ?)',
            [beli.nama_bahan, 'masuk', qtyTerima, 'pembelian', String(pembelian_stok_id), req.user.username]
        );

        // Update qty_diterima di item_pengajuan_stok
        if (beli.nomor_pengajuan) {
            await connection.query(
                'UPDATE item_pengajuan_stok SET qty_diterima = qty_diterima + ? WHERE nomor_pengajuan = ? AND nama_bahan = ?',
                [qtyTerima, beli.nomor_pengajuan, beli.nama_bahan]
            );

            // Cek apakah semua item sudah diterima → selesai
            const [items] = await connection.query(
                'SELECT qty_diajukan, qty_diterima FROM item_pengajuan_stok WHERE nomor_pengajuan = ?',
                [beli.nomor_pengajuan]
            );
            const semua = items.every(i => parseFloat(i.qty_diterima) >= parseFloat(i.qty_diajukan));
            if (semua) {
                await connection.query(
                    "UPDATE pengajuan_stok SET status = 'selesai' WHERE nomor_pengajuan = ?",
                    [beli.nomor_pengajuan]
                );
            }
        }

        await connection.commit();
        res.json({ message: `${qtyTerima} ${beli.nama_bahan} berhasil diterima di gudang` });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;
