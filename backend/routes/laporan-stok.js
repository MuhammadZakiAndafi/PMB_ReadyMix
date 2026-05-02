const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const authStok = authorizeRoles('tim_produksi', 'admin_keuangan', 'super_admin', 'owner');

// ── GET laporan mutasi harian ────────────────────────────────────────────────
// Query: ?tanggal=YYYY-MM-DD (default: hari ini)
// Return: per bahan baku — stok awal, masuk, keluar, stok akhir
router.get('/harian', authenticateToken, authStok, async (req, res) => {
    try {
        const tanggal = req.query.tanggal || new Date().toISOString().slice(0, 10);

        // Ambil semua bahan baku
        const [bahanBaku] = await pool.query(
            'SELECT nama, satuan, stok_saat_ini, stok_minimum FROM bahan_baku ORDER BY nama ASC'
        );

        // Mutasi masuk pada tanggal tersebut
        const [masuk] = await pool.query(`
            SELECT nama_bahan, SUM(jumlah) AS total_masuk
            FROM mutasi_stok
            WHERE jenis_mutasi = 'masuk' AND DATE(dibuat_pada) = ?
            GROUP BY nama_bahan
        `, [tanggal]);

        // Mutasi keluar pada tanggal tersebut
        const [keluar] = await pool.query(`
            SELECT nama_bahan, SUM(jumlah) AS total_keluar
            FROM mutasi_stok
            WHERE jenis_mutasi = 'keluar' AND DATE(dibuat_pada) = ?
            GROUP BY nama_bahan
        `, [tanggal]);

        const masukMap  = Object.fromEntries(masuk.map(r  => [r.nama_bahan, parseFloat(r.total_masuk)]));
        const keluarMap = Object.fromEntries(keluar.map(r => [r.nama_bahan, parseFloat(r.total_keluar)]));

        const laporan = bahanBaku.map(b => {
            const tm = masukMap[b.nama]  || 0;
            const tk = keluarMap[b.nama] || 0;
            const stokAkhir = parseFloat(b.stok_saat_ini);
            const stokAwal  = stokAkhir - tm + tk;
            return {
                id:           b.nama,
                nama:         b.nama,
                satuan:       b.satuan,
                stok_minimum: parseFloat(b.stok_minimum || 0),
                stok_awal:    Math.max(stokAwal, 0),
                masuk:        tm,
                keluar:       tk,
                stok_akhir:   stokAkhir,
            };
        });

        res.json({ tanggal, laporan });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET laporan stok bulanan (rekap per bulan) ───────────────────────────────
// Query: ?bulan=YYYY-MM (default: bulan ini)
router.get('/bulanan', authenticateToken, authStok, async (req, res) => {
    try {
        const bulan = req.query.bulan || new Date().toISOString().slice(0, 7); // YYYY-MM
        const [year, month] = bulan.split('-').map(Number);

        const [bahanBaku] = await pool.query(
            'SELECT nama, satuan, stok_saat_ini, stok_minimum FROM bahan_baku ORDER BY nama ASC'
        );

        // Total masuk bulan ini
        const [masuk] = await pool.query(`
            SELECT nama_bahan, SUM(jumlah) AS total_masuk
            FROM mutasi_stok
            WHERE jenis_mutasi = 'masuk' AND YEAR(dibuat_pada) = ? AND MONTH(dibuat_pada) = ?
            GROUP BY nama_bahan
        `, [year, month]);

        // Total keluar bulan ini
        const [keluar] = await pool.query(`
            SELECT nama_bahan, SUM(jumlah) AS total_keluar
            FROM mutasi_stok
            WHERE jenis_mutasi = 'keluar' AND YEAR(dibuat_pada) = ? AND MONTH(dibuat_pada) = ?
            GROUP BY nama_bahan
        `, [year, month]);

        // Tren harian keluar
        const [trenHarian] = await pool.query(`
            SELECT DATE(dibuat_pada) AS tanggal, nama_bahan, SUM(jumlah) AS jumlah
            FROM mutasi_stok
            WHERE jenis_mutasi = 'keluar' AND YEAR(dibuat_pada) = ? AND MONTH(dibuat_pada) = ?
            GROUP BY DATE(dibuat_pada), nama_bahan
            ORDER BY tanggal ASC
        `, [year, month]);

        // Pengadaan (pembelian stok yang sudah tiba) bulan ini
        const [pengadaan] = await pool.query(`
            SELECT ps.id, ps.nama_bahan, ps.qty_dibeli AS jumlah_diterima, ps.total_biaya AS harga_total,
                   ps.tanggal_beli AS tiba_pada,
                   (SELECT diajukan_oleh FROM pengajuan_stok WHERE nomor_pengajuan = ps.nomor_pengajuan LIMIT 1) AS nama_supplier
            FROM pembelian_stok ps
            WHERE YEAR(ps.tanggal_beli) = ? AND MONTH(ps.tanggal_beli) = ?
            ORDER BY ps.tanggal_beli DESC
        `, [year, month]);

        const masukMap  = Object.fromEntries(masuk.map(r  => [r.nama_bahan, parseFloat(r.total_masuk)]));
        const keluarMap = Object.fromEntries(keluar.map(r => [r.nama_bahan, parseFloat(r.total_keluar)]));

        const laporan = bahanBaku.map(b => {
            const tm = masukMap[b.nama]  || 0;
            const tk = keluarMap[b.nama] || 0;
            const stokAkhir = parseFloat(b.stok_saat_ini);
            const stokAwal  = stokAkhir - tm + tk;
            return {
                id:           b.nama,
                nama:         b.nama,
                satuan:       b.satuan,
                stok_minimum: parseFloat(b.stok_minimum || 0),
                stok_awal:    Math.max(stokAwal, 0),
                masuk:        tm,
                keluar:       tk,
                stok_akhir:   stokAkhir,
                tren:         trenHarian.filter(t => t.nama_bahan === b.nama),
            };
        });

        res.json({ bulan, laporan, pengadaan });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET ringkasan mutasi per bahan baku ─────────────────────────────────────
// Query: ?bahan_baku_id=X&dari=YYYY-MM-DD&sampai=YYYY-MM-DD
router.get('/mutasi', authenticateToken, authStok, async (req, res) => {
    try {
        const { bahan_baku_id, dari, sampai } = req.query;
        const dateFrom = dari   || new Date(new Date().setDate(1)).toISOString().slice(0,10);
        const dateTo   = sampai || new Date().toISOString().slice(0,10);

        let whereClause = 'WHERE DATE(ms.dibuat_pada) BETWEEN ? AND ?';
        const params = [dateFrom, dateTo];
        if (bahan_baku_id) { whereClause += ' AND ms.nama_bahan = ?'; params.push(bahan_baku_id); }

        // field yang benar sesuai schema mutasi_stok:
        // jenis_mutasi (bukan tipe), dicatat_oleh (bukan dibuat_oleh), nama_bahan JOIN ke bahan_baku.nama
        const [rows] = await pool.query(`
            SELECT ms.id, ms.nama_bahan, bb.satuan,
                   ms.jenis_mutasi, ms.jumlah,
                   ms.referensi_tipe, ms.referensi_id,
                   ms.dicatat_oleh, ms.dibuat_pada
            FROM mutasi_stok ms
            JOIN bahan_baku bb ON ms.nama_bahan = bb.nama
            ${whereClause}
            ORDER BY ms.dibuat_pada DESC
            LIMIT 200
        `, params);

        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST penyesuaian stok (Stock Opname) ────────────────────────────────────
router.post('/opname', authenticateToken, authorizeRoles('tim_produksi', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { nama_bahan, jumlah_aktual, alasan } = req.body;

        if (!nama_bahan || jumlah_aktual === undefined || !alasan) {
            throw new Error('Semua field wajib diisi (nama_bahan, jumlah_aktual, alasan)');
        }

        const [bahanRows] = await connection.query(
            'SELECT stok_saat_ini FROM bahan_baku WHERE nama = ? FOR UPDATE',
            [nama_bahan]
        );
        if (bahanRows.length === 0) throw new Error('Bahan baku tidak ditemukan');

        const stokSistem = parseFloat(bahanRows[0].stok_saat_ini);
        const aktual = parseFloat(jumlah_aktual);
        
        if (stokSistem === aktual) {
            throw new Error('Jumlah aktual sama dengan stok sistem, tidak ada penyesuaian yang perlu dilakukan.');
        }

        const selisih = Math.abs(aktual - stokSistem);
        const jenis_mutasi = aktual > stokSistem ? 'masuk' : 'keluar';

        // Update stok utama
        await connection.query('UPDATE bahan_baku SET stok_saat_ini = ? WHERE nama = ?', [aktual, nama_bahan]);

        // Catat ke mutasi
        const refId = `OPNAME-${Date.now().toString().slice(-6)}`;
        // Keterangan alasan kita simpan ke referensi_id jika muat, atau dipotong.
        // Karena referensi_id VARCHAR(30), "OPNAME: " + alasan.
        const refReason = `OPNAME: ${alasan}`.substring(0, 30);
        await connection.query(
            'INSERT INTO mutasi_stok (nama_bahan, jenis_mutasi, jumlah, referensi_tipe, referensi_id, dicatat_oleh) VALUES (?, ?, ?, ?, ?, ?)',
            [nama_bahan, jenis_mutasi, selisih, 'penyesuaian_stok', refReason, req.user.username]
        );

        await connection.commit();
        res.json({ message: 'Penyesuaian stok (Opname) berhasil disimpan', jenis_mutasi, selisih });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;
