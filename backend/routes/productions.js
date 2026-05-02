const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

// ── GET antrian produksi ─────────────────────────────────────────────────────
router.get('/antrian', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.*, pl.nama AS nama_pelanggan,
                   mb.kode AS kode_mutu, mb.deskripsi AS deskripsi_mutu,
                   mb.resep_semen_kg, mb.resep_pasir_kg, mb.resep_split_kg,
                   mb.resep_obat_liter, mb.resep_air_liter,
                   lp.nama_lokasi, lp.jarak_km
            FROM pesanan p
            LEFT JOIN pelanggan    pl ON p.pelanggan_id = pl.id
            LEFT JOIN mutu_beton   mb ON p.kode_mutu        = mb.kode
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id       = lp.id
            WHERE p.status IN ('antrian_produksi', 'sedang_produksi')
            ORDER BY p.tenggat_pelunasan ASC, p.dibuat_pada ASC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST mulai produksi (potong stok — dalam transaction) ───────────────────
router.post('/:id/mulai', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const pesananId = req.params.id;

        const [pesananRows] = await connection.query('SELECT * FROM pesanan WHERE id = ? FOR UPDATE', [pesananId]);
        if (pesananRows.length === 0) throw new Error('Pesanan tidak ditemukan');
        const pesanan = pesananRows[0];
        if (pesanan.status !== 'sedang_produksi' && pesanan.status !== 'antrian_produksi')
            throw new Error(`Status "${pesanan.status}" — pesanan harus dalam status produksi untuk mulai batching`);

        // Ambil resep mutu beton
        const [mutuRows] = await connection.query('SELECT * FROM mutu_beton WHERE kode = ?', [pesanan.kode_mutu]);
        if (mutuRows.length === 0) throw new Error('Resep mutu beton tidak ditemukan');
        const resep = mutuRows[0];

        const vol    = parseFloat(pesanan.volume_m3 || 0);
        const ekstra = parseFloat(pesanan.tambahan_obat_liter || 0);

        const kebutuhan = [
            { nama: 'Semen', jumlah: resep.resep_semen_kg  * vol },
            { nama: 'Pasir', jumlah: resep.resep_pasir_kg  * vol },
            { nama: 'Split', jumlah: resep.resep_split_kg  * vol },
            { nama: 'Obat',  jumlah: resep.resep_obat_liter * vol + ekstra },
            { nama: 'Air',   jumlah: resep.resep_air_liter  * vol },
        ];

        const terpakai = {};

        for (const item of kebutuhan) {
            const [bahanRows] = await connection.query(
                'SELECT nama, stok_saat_ini FROM bahan_baku WHERE nama = ? FOR UPDATE',
                [item.nama]
            );
            if (bahanRows.length === 0) throw new Error(`Bahan "${item.nama}" tidak terdaftar`);
            if (parseFloat(bahanRows[0].stok_saat_ini) < item.jumlah)
                throw new Error(`Stok ${item.nama} tidak cukup. Butuh: ${item.jumlah}, Tersedia: ${bahanRows[0].stok_saat_ini}`);

            // Kurangi stok
            await connection.query('UPDATE bahan_baku SET stok_saat_ini = stok_saat_ini - ? WHERE nama = ?', [item.jumlah, item.nama]);

            // Log mutasi
            await connection.query(
                'INSERT INTO mutasi_stok (nama_bahan, jenis_mutasi, jumlah, referensi_tipe, referensi_id, dicatat_oleh) VALUES (?, ?, ?, ?, ?, ?)',
                [item.nama, 'keluar', item.jumlah, 'produksi', pesananId, req.user.username]
            );

            terpakai[item.nama] = item.jumlah;
        }

        // Insert ke produksi (pesanan_id adalah PK)
        await connection.query(`
            INSERT INTO produksi (
                pesanan_id, dikerjakan_oleh, dimulai_pada,
                semen_terpakai_kg, pasir_terpakai_kg, split_terpakai_kg,
                obat_terpakai_liter, air_terpakai_liter
            ) VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?)
        `, [
            pesananId, req.user.username,
            terpakai['Semen'], terpakai['Pasir'], terpakai['Split'],
            terpakai['Obat'], terpakai['Air'],
        ]);

        await connection.query("UPDATE pesanan SET status = 'sedang_produksi' WHERE id = ?", [pesananId]);
        const statusDari = pesanan.status; // bisa antrian_produksi atau sedang_produksi
        await connection.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [pesananId, statusDari, 'sedang_produksi', req.user.username, 'Batching dimulai — stok bahan baku terpotong otomatis']
        );

        await connection.commit();
        res.json({ message: 'Produksi dimulai. Stok berhasil dipotong.', terpakai });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT upload hasil uji lab ─────────────────────────────────────────────────
router.put('/:pesananId/uji-lab', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), upload.single('document'), async (req, res) => {
    try {
        const { pesananId } = req.params;
        const { catatan }   = req.body;
        const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

        await pool.query(
            'UPDATE produksi SET file_uji_lab = ?, hasil_uji_lab = ?, uji_lab_pada = CURRENT_TIMESTAMP, uji_lab_oleh = ? WHERE pesanan_id = ?',
            [fileUrl, catatan, req.user.username, pesananId]
        );
        res.json({ message: 'Hasil uji lab berhasil diunggah' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET detail produksi satu pesanan ────────────────────────────────────────
router.get('/:pesananId', authenticateToken, authorizeRoles('tim_produksi', 'super_admin', 'admin_keuangan'), async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT pr.*, pg.nama_lengkap AS nama_operator FROM produksi pr LEFT JOIN pengguna pg ON pr.dikerjakan_oleh = pg.username WHERE pr.pesanan_id = ?',
            [req.params.pesananId]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Data produksi tidak ditemukan' });
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
