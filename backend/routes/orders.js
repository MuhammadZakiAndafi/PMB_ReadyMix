const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// ── Helpers ─────────────────────────────────────────────────────────────────

async function generateOrderId() {
    const date   = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `ORD-${date}-`;
    const [rows] = await pool.query(
        'SELECT id FROM pesanan WHERE id LIKE ? ORDER BY id DESC LIMIT 1',
        [prefix + '%']
    );
    const seq = rows.length > 0 ? parseInt(rows[0].id.split('-')[2]) + 1 : 1;
    return prefix + seq.toString().padStart(4, '0');
}

const STATUS_LABEL = {
    menunggu_survei:             'Menunggu Survei',
    menunggu_pembayaran:         'Menunggu Pembayaran',
    review_pembayaran:           'Verifikasi Pembayaran',
    antrian_produksi:            'Antrean Produksi',
    sedang_produksi:             'Sedang Diproduksi',
    sedang_kirim:                'Sedang Dikirim',
    menunggu_pelunasan:          'Menunggu Pelunasan',
    review_pelunasan:            'Verifikasi Pelunasan',
    menunggu_konfirmasi_selesai: 'Menunggu Konfirmasi Selesai',
    selesai:                     'Selesai',
    dibatalkan:                  'Dibatalkan',
};

async function logStatus(pesananId, dari, ke, oleh, keterangan = null) {
    if (dari === ke) return;
    await pool.query(
        'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
        [pesananId, dari, ke, oleh, keterangan]
    );
}

// Hitung total harga di sisi aplikasi (tidak disimpan ke DB — 3NF)
function hitungTotal(hargaSnapshot, volume, perluPompa, biayaPompa, tambahanObat) {
    if (!volume) return 0;
    let total = parseFloat(volume) * parseFloat(hargaSnapshot);
    if (perluPompa) total += parseFloat(biayaPompa || 0);
    // Obat tambahan: biaya ditanggung perusahaan (tidak dibebankan ke customer)
    return total;
}

// ── GET pesanan by no HP (publik, untuk tracking dari landing page) ──────────
router.get('/by-phone', async (req, res) => {
    try {
        const { no_hp } = req.query;
        if (!no_hp || no_hp.length < 8) {
            return res.status(400).json({ message: 'Nomor HP tidak valid' });
        }

        // Cari pelanggan berdasarkan no HP
        const [pelangganRows] = await pool.query(
            'SELECT id FROM pelanggan WHERE no_hp = ?',
            [no_hp.trim()]
        );

        if (pelangganRows.length === 0) {
            return res.json([]); // tidak ada, return array kosong
        }

        const pelangganId = pelangganRows[0].id;

        const [orders] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status, p.kode_mutu, p.volume_m3,
                   p.metode_bayar, p.dibuat_pada,
                   lp.nama_lokasi
            FROM pesanan p
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE p.pelanggan_id = ?
            AND p.status != 'dibatalkan'
            ORDER BY p.dibuat_pada DESC
            LIMIT 10
        `, [pelangganId]);

        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET semua pesanan ────────────────────────────────────────────────────────
router.get('/', authenticateToken, authorizeRoles('admin_sales', 'admin_keuangan', 'tim_produksi', 'tim_lapangan', 'lapangan', 'super_admin', 'owner'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.*, pl.nama AS nama_pelanggan, pl.no_hp AS no_hp_pelanggan,
                   mb.kode AS kode_mutu,
                   lp.nama_lokasi, lp.alamat_lengkap, lp.latitude, lp.longitude, lp.jarak_km,
                   pr.dimulai_pada AS produksi_dimulai_pada,
                   inv.grand_total, inv.sisa_tagihan, inv.nomor_invoice, inv.nomor_kolektif
            FROM pesanan p
            LEFT JOIN pelanggan   pl ON p.pelanggan_id = pl.id
            LEFT JOIN mutu_beton  mb ON p.kode_mutu = mb.kode
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            LEFT JOIN produksi    pr ON p.id = pr.pesanan_id
            LEFT JOIN invoice     inv ON p.id = inv.pesanan_id
            ORDER BY p.dibuat_pada DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET detail satu pesanan ──────────────────────────────────────────────────
router.get('/:id', authenticateToken, authorizeRoles('admin_sales', 'admin_keuangan', 'tim_produksi', 'tim_lapangan', 'super_admin', 'owner'), async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.*, pl.nama AS nama_pelanggan, pl.nama_perusahaan, pl.email, pl.no_hp AS no_hp_pelanggan,
                   mb.kode AS kode_mutu, mb.deskripsi AS deskripsi_mutu,
                   lp.nama_lokasi, lp.alamat_lengkap, lp.latitude, lp.longitude, lp.jarak_km,
                   inv.grand_total, inv.sisa_tagihan, inv.nomor_invoice, inv.nomor_kolektif, inv.file_invoice_pdf
            FROM pesanan p
            LEFT JOIN pelanggan    pl ON p.pelanggan_id = pl.id
            LEFT JOIN mutu_beton   mb ON p.kode_mutu = mb.kode
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            LEFT JOIN invoice      inv ON p.id = inv.pesanan_id
            WHERE p.id = ?
        `, [req.params.id]);
 
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        const pesanan = rows[0];
 
        const [logs]       = await pool.query(
            'SELECT ls.*, pg.nama_lengkap AS nama_pengubah FROM log_status_pesanan ls LEFT JOIN pengguna pg ON ls.diubah_oleh = pg.username WHERE ls.pesanan_id = ? ORDER BY ls.dibuat_pada ASC',
            [req.params.id]
        );
        const [pembayaran] = await pool.query(`
            SELECT pmb.* 
            FROM pembayaran pmb
            JOIN invoice inv ON pmb.nomor_invoice = inv.nomor_invoice
            WHERE inv.pesanan_id = ?
            ORDER BY pmb.dibuat_pada DESC
        `, [req.params.id]);
        const [pengiriman] = await pool.query(`
            SELECT pg.*, peng.nama_lengkap AS nama_pic
            FROM pengiriman pg
            LEFT JOIN pengguna peng ON pg.pic_lapangan = peng.username
            WHERE pg.pesanan_id = ? LIMIT 1
        `, [req.params.id]);

        let truk = [];
        if (pengiriman.length > 0) {
            const [dk] = await pool.query(`
                SELECT dk.*, k.jenis, k.kapasitas_m3, k.nama_pengemudi, k.no_hp_pengemudi
                FROM detail_kendaraan_kirim dk
                JOIN kendaraan k ON dk.no_polisi = k.no_polisi
                WHERE dk.pesanan_id = ?
            `, [req.params.id]);
            truk = dk;
        }

        // Hitung total di aplikasi
        const [param] = await pool.query("SELECT nilai FROM parameter_sistem WHERE kunci = 'biaya_pompa'");
        const biayaPompa = param.length > 0 ? parseFloat(param[0].nilai) : 500000;
        const total_harga = hitungTotal(pesanan.harga_snapshot_per_m3, pesanan.volume_m3, pesanan.perlu_pompa, biayaPompa, pesanan.tambahan_obat_liter);

        res.json({
            ...pesanan,
            total_harga,                  // dihitung, tidak dari DB
            sisa_pelunasan: total_harga - parseFloat(pesanan.dp_jumlah || 0),
            log_status: logs,
            pembayaran,
            pengiriman: pengiriman.length > 0 ? { ...pengiriman[0], truk } : null,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST buat pesanan baru ───────────────────────────────────────────────────
router.post('/', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const {
            pelanggan_id,
            lokasi_id,         // wajib — harus sudah ada di lokasi_proyek
            kode_mutu,
            nama_proyek,
            volume_m3,
            metode_bayar,
            dp_jumlah,
            tenggat_pelunasan,
            perlu_survei,
            perlu_uji_lab,
            perlu_uji_slump,
            perlu_pompa,
            tambahan_obat_liter,
            jadwal_produksi,   // kapan beton harus diproduksi (opsional jika survei)
        } = req.body;

        if (!pelanggan_id || !lokasi_id || !kode_mutu || !nama_proyek || !metode_bayar) {
            return res.status(400).json({ message: 'pelanggan_id, lokasi_id, kode_mutu, nama_proyek, metode_bayar wajib diisi.' });
        }

        // Validasi lokasi milik pelanggan ini
        const [lokasiRows] = await pool.query(
            'SELECT id FROM lokasi_proyek WHERE id = ? AND pelanggan_id = ?',
            [lokasi_id, pelanggan_id]
        );
        if (lokasiRows.length === 0)
            return res.status(400).json({ message: 'lokasi_id tidak valid atau bukan milik pelanggan ini' });

        // Ambil snapshot harga
        const [mutuRows] = await pool.query('SELECT harga_per_m3 FROM mutu_beton WHERE kode = ? AND aktif = TRUE', [kode_mutu]);
        if (mutuRows.length === 0) return res.status(400).json({ message: 'Kode mutu tidak ditemukan atau tidak aktif' });
        const harga_snapshot_per_m3 = mutuRows[0].harga_per_m3;

        // Ambil snapshot biaya pompa
        const [paramRows] = await pool.query("SELECT kunci, nilai FROM parameter_sistem WHERE kunci IN ('biaya_pompa', 'ppn_persentase')");
        let biaya_pompa_snapshot = 500000;
        let ppn_persentase = 11;
        paramRows.forEach(row => {
            if (row.kunci === 'biaya_pompa') biaya_pompa_snapshot = parseFloat(row.nilai);
            if (row.kunci === 'ppn_persentase') ppn_persentase = parseFloat(row.nilai);
        });
        const biaya_obat_snapshot = 0; // Obat tambahan ditanggung perusahaan

        const orderId = await generateOrderId();
        
        // Kalkulasi DPP dan PPN Awal
        const initialVolume = volume_m3 || 0;
        const hargaBeton = parseFloat(initialVolume) * parseFloat(harga_snapshot_per_m3 || 0);
        const biayaPompa = perlu_pompa ? parseFloat(biaya_pompa_snapshot || 0) : 0;
        const dpp = hargaBeton + biayaPompa;
        const ppn = dpp * (ppn_persentase / 100);

        // Logika Status & Tempo
        let status = perlu_survei ? 'menunggu_survei' : 'menunggu_pembayaran';
        if (!perlu_survei && metode_bayar === 'tempo') {
            status = 'antrian_produksi'; // Bypass pembayaran jika tempo dan tidak perlu survei
        }

        await pool.query(`
            INSERT INTO pesanan (
                id, pelanggan_id, kode_mutu, lokasi_id,
                harga_snapshot_per_m3, biaya_pompa_snapshot, biaya_obat_snapshot, nama_proyek, volume_m3,
                perlu_survei, perlu_uji_lab, perlu_uji_slump, perlu_pompa,
                tambahan_obat_liter, jadwal_produksi, metode_bayar, dp_jumlah, dp_persentase, tenggat_pelunasan,
                status, dibuat_oleh, ppn_persentase, dpp, ppn
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            orderId, pelanggan_id, kode_mutu, lokasi_id,
            harga_snapshot_per_m3, biaya_pompa_snapshot, biaya_obat_snapshot, nama_proyek, volume_m3 || null,
            perlu_survei ? 1 : 0, perlu_uji_lab ? 1 : 0, perlu_uji_slump ? 1 : 0, perlu_pompa ? 1 : 0,
            tambahan_obat_liter || 0,
            jadwal_produksi || null,   // null jika perlu survei dulu
            metode_bayar, metode_bayar === 'tempo' ? 0 : (dp_jumlah || 0), metode_bayar === 'tempo' ? 0 : (req.body.dp_persentase || null), tenggat_pelunasan || null,
            status, req.user.username, ppn_persentase, dpp, ppn
        ]);

        // Terbitkan Invoice (3NF)
        const invoiceId = orderId.replace('ORD-', 'INV-');
        await pool.query(`
            INSERT INTO invoice (
                nomor_invoice, pesanan_id, tanggal_terbit, jatuh_tempo, 
                total_dpp, total_ppn, grand_total, sisa_tagihan, status_pembayaran
            ) VALUES (?, ?, CURRENT_DATE, ?, ?, ?, ?, ?, ?)
        `, [
            invoiceId, orderId, 
            metode_bayar === 'tempo' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : new Date(),
            dpp, ppn, (dpp + ppn), (dpp + ppn), 'belum_bayar'
        ]);

        await logStatus(orderId, null, status, req.user.username, 'Pesanan dibuat');
        res.status(201).json({ message: 'Pesanan berhasil dibuat', orderId, status: STATUS_LABEL[status] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error saat membuat pesanan' });
    }
});

// ── PUT update volume (setelah survei) ──────────────────────────────────────
router.put('/:id/volume', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { volume_m3, jadwal_survei, dp_jumlah, jadwal_produksi } = req.body;
        const [rows] = await pool.query('SELECT * FROM pesanan WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        const pesanan = rows[0];

        const updates = {};
        let finalVolume = pesanan.volume_m3;
        
        if (volume_m3) {
            updates.volume_m3 = volume_m3;
            finalVolume = volume_m3;
        }
        if (jadwal_survei)      updates.jadwal_survei  = jadwal_survei;
        if (dp_jumlah !== undefined) updates.dp_jumlah = dp_jumlah;
        // jadwal_produksi diisi bersamaan dengan volume saat survei selesai
        if (jadwal_produksi)    updates.jadwal_produksi = jadwal_produksi;

        // Kalkulasi DPP dan PPN
        const hargaBeton = parseFloat(finalVolume || 0) * parseFloat(pesanan.harga_snapshot_per_m3 || 0);
        const biayaPompa = pesanan.perlu_pompa ? parseFloat(pesanan.biaya_pompa_snapshot || 0) : 0;
        const dpp = hargaBeton + biayaPompa;
        const ppn = dpp * (parseFloat(pesanan.ppn_persentase || 0) / 100);
        
        updates.dpp = dpp;
        updates.ppn = ppn;

        // Logika Status: Menunggu Survei -> Menunggu Pembayaran ATAU Antrian Produksi (Jika Tempo)
        let newStatus = pesanan.status;
        if (pesanan.status === 'menunggu_survei' && volume_m3) {
            if (pesanan.metode_bayar === 'tempo') {
                newStatus = 'antrian_produksi';
                updates.dp_jumlah = 0; // Pastikan DP 0 untuk tempo
            } else {
                newStatus = 'menunggu_pembayaran';
            }
            updates.status = newStatus;
        }

        const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
        await pool.query(`UPDATE pesanan SET ${setClauses} WHERE id = ?`, [...Object.values(updates), req.params.id]);

        // Perbarui nilai Invoice jika DPP/PPN berubah
        if (updates.dpp !== undefined || updates.ppn !== undefined) {
            const grand_total = updates.dpp + updates.ppn;
            
            // Ambil total yang sudah dibayar (disetujui)
            const [payRows] = await pool.query(`
                SELECT SUM(pb.jumlah) as total_bayar
                FROM pembayaran pb
                JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice
                WHERE inv.pesanan_id = ? AND pb.status = 'disetujui'
            `, [req.params.id]);
            
            const total_bayar = parseFloat(payRows[0].total_bayar || 0);
            const sisa_tagihan = grand_total - total_bayar;
 
            await pool.query(`
                UPDATE invoice 
                SET total_dpp = ?, total_ppn = ?, grand_total = ?, sisa_tagihan = ?
                WHERE pesanan_id = ?
            `, [updates.dpp, updates.ppn, grand_total, sisa_tagihan, req.params.id]);
        }

        if (newStatus !== pesanan.status)
            await logStatus(req.params.id, pesanan.status, newStatus, req.user.username, 'Volume & jadwal produksi diperbarui setelah survei');

        res.json({ message: 'Pesanan diperbarui' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT batalkan pesanan ─────────────────────────────────────────────────────
router.put('/:id/batal', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { keterangan } = req.body;
        const [rows] = await connection.query('SELECT status FROM pesanan WHERE id = ? FOR UPDATE', [req.params.id]);
        if (rows.length === 0) throw new Error('Pesanan tidak ditemukan');
        const { status } = rows[0];

        if (['selesai', 'dibatalkan', 'sedang_kirim', 'menunggu_konfirmasi_selesai'].includes(status))
            throw new Error(`Pesanan status "${status}" tidak bisa dibatalkan dari antarmuka ini`);

        // Jika status sedang_produksi, berarti stok sudah dipotong. Kembalikan stoknya.
        if (status === 'sedang_produksi') {
            const [prodRows] = await connection.query('SELECT * FROM produksi WHERE pesanan_id = ?', [req.params.id]);
            if (prodRows.length > 0) {
                const p = prodRows[0];
                const bahanKembali = [
                    { nama: 'Semen', jumlah: p.semen_terpakai_kg },
                    { nama: 'Pasir', jumlah: p.pasir_terpakai_kg },
                    { nama: 'Split', jumlah: p.split_terpakai_kg },
                    { nama: 'Obat',  jumlah: p.obat_terpakai_liter },
                    { nama: 'Air',   jumlah: p.air_terpakai_liter },
                ];

                for (const item of bahanKembali) {
                    if (item.jumlah > 0) {
                        await connection.query('UPDATE bahan_baku SET stok_saat_ini = stok_saat_ini + ? WHERE nama = ?', [item.jumlah, item.nama]);
                        await connection.query(
                            'INSERT INTO mutasi_stok (nama_bahan, jenis_mutasi, jumlah, referensi_tipe, referensi_id, dicatat_oleh) VALUES (?, ?, ?, ?, ?, ?)',
                            [item.nama, 'masuk', item.jumlah, 'pembatalan_pesanan', req.params.id, req.user.username + ' (Refund)']
                        );
                    }
                }
            }
        }

        await connection.query("UPDATE pesanan SET status = 'dibatalkan' WHERE id = ?", [req.params.id]);
        await connection.query(
            'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
            [req.params.id, status, 'dibatalkan', req.user.username, keterangan || 'Dibatalkan']
        );
        
        await connection.commit();
        res.json({ message: 'Pesanan berhasil dibatalkan' + (status === 'sedang_produksi' ? ' dan stok dipulihkan' : '') });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(400).json({ message: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

// ── PUT assign petugas survei (Admin Sales) ─────────────────────────────────
// Admin Sales pilih petugas tim lapangan + tetapkan jadwal survei
router.put('/:id/assign-survei', authenticateToken, authorizeRoles('admin_sales', 'super_admin'), async (req, res) => {
    try {
        const { petugas_survei, jadwal_survei } = req.body;
        if (!petugas_survei || !jadwal_survei)
            return res.status(400).json({ message: 'petugas_survei dan jadwal_survei wajib diisi' });

        const [rows] = await pool.query('SELECT status FROM pesanan WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        if (rows[0].status !== 'menunggu_survei')
            return res.status(400).json({ message: 'Pesanan tidak dalam status menunggu survei' });

        // Verifikasi bahwa petugas adalah tim_lapangan
        const [userRows] = await pool.query(
            "SELECT username FROM pengguna WHERE username = ? AND peran IN ('tim_lapangan', 'lapangan')",
            [petugas_survei]
        );
        if (userRows.length === 0)
            return res.status(400).json({ message: 'Petugas survei tidak valid atau bukan tim lapangan' });

        await pool.query(
            'UPDATE pesanan SET petugas_survei = ?, jadwal_survei = ? WHERE id = ?',
            [petugas_survei, jadwal_survei, req.params.id]
        );
        await logStatus(req.params.id, 'menunggu_survei', 'menunggu_survei', req.user.username,
            `Survei ditugaskan ke ${petugas_survei}, jadwal: ${jadwal_survei}`);

        res.json({ message: `Survei berhasil ditugaskan ke ${petugas_survei}` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── PUT selesai survei (Tim Lapangan): upload foto + input hasil ─────────────
const uploadMiddleware = require('../middleware/upload');
router.put('/:id/selesai-survei', authenticateToken, authorizeRoles('tim_lapangan', 'lapangan', 'admin_sales', 'super_admin'),
    uploadMiddleware.single('foto_survei'),
    async (req, res) => {
    try {
        const { hasil_catatan, hasil_volume_est } = req.body;
        const [rows] = await pool.query(
            'SELECT status, petugas_survei FROM pesanan WHERE id = ?', [req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        if (rows[0].status !== 'menunggu_survei')
            return res.status(400).json({ message: 'Pesanan tidak dalam status menunggu survei' });

        // Jika role tim_lapangan, pastikan dia yang ditugaskan
        const role = req.user.role || req.user.peran;
        if (['tim_lapangan', 'lapangan'].includes(role) && rows[0].petugas_survei !== req.user.username)
            return res.status(403).json({ message: 'Anda tidak ditugaskan untuk survei pesanan ini' });

        const foto_url = req.file ? `/uploads/${req.file.filename}` : null;
        const volEst   = hasil_volume_est ? parseFloat(hasil_volume_est) : null;

        const updateFields = {
            waktu_survei:     new Date(),
            hasil_catatan:    hasil_catatan || null,
            hasil_volume_est: volEst,
        };
        if (foto_url) updateFields.foto_survei = foto_url;

        // PENTING: Status tetap 'menunggu_survei' agar Admin Sales bisa melihat hasil dan mengesahkan volume & jadwal_produksi.
        // updateFields.status = 'menunggu_pembayaran';
        // if (volEst) updateFields.volume_m3 = volEst;

        const setClauses = Object.keys(updateFields).map(k => `${k} = ?`).join(', ');
        await pool.query(
            `UPDATE pesanan SET ${setClauses} WHERE id = ?`,
            [...Object.values(updateFields), req.params.id]
        );
        await logStatus(req.params.id, 'menunggu_survei', 'menunggu_survei', req.user.username,
            hasil_catatan || 'Survei selesai dilakukan. Menunggu pengesahan Admin Sales');

        res.json({ message: 'Survei selesai. Menunggu pengesahan Admin Sales.', foto_url });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});


// ── PUT konfirmasi ke produksi (Tim Produksi): antrian_produksi → sedang_produksi ──────────────────
router.put('/:id/antrian', authenticateToken, authorizeRoles('tim_produksi', 'produksi', 'super_admin'), async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT status FROM pesanan WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        if (rows[0].status !== 'antrian_produksi')
            return res.status(400).json({ message: 'Hanya pesanan berstatus antrian_produksi yang bisa dikonfirmasi ke produksi' });

        // Ubah status ke sedang_produksi — pesanan akan menghilang dari Pesanan Masuk
        await pool.query("UPDATE pesanan SET status = 'sedang_produksi' WHERE id = ?", [req.params.id]);
        await logStatus(req.params.id, 'antrian_produksi', 'sedang_produksi', req.user.username, 'Dikonfirmasi ke proses produksi');

        res.json({ message: 'Pesanan dikonfirmasi ke proses produksi', status: 'sedang_produksi' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET public tracking by Order ID ─────────────────────────────────────────
router.get('/publik/:id', async (req, res) => {
    try {
        const orderId = req.params.id.toUpperCase();
        const [rows] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status, p.volume_m3, p.metode_bayar, p.dibuat_pada,
                   p.harga_snapshot_per_m3, p.dp_jumlah, p.tenggat_pelunasan, p.perlu_pompa, p.tambahan_obat_liter,
                   inv.nomor_kolektif,
                   pl.nama AS nama_pelanggan, pl.no_hp AS no_hp_pelanggan, pl.nama_perusahaan,
                   mb.kode AS kode_mutu,
                   lp.nama_lokasi, lp.alamat_lengkap
            FROM pesanan p
            LEFT JOIN pelanggan    pl  ON p.pelanggan_id = pl.id
            LEFT JOIN mutu_beton   mb  ON p.kode_mutu    = mb.kode
            LEFT JOIN lokasi_proyek lp  ON p.lokasi_id    = lp.id
            LEFT JOIN invoice      inv ON p.id           = inv.pesanan_id
            WHERE p.id = ?
        `, [orderId]);

        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        const pesanan = rows[0];

        const [logs]       = await pool.query(
            'SELECT status_ke, dibuat_pada, keterangan FROM log_status_pesanan WHERE pesanan_id = ? ORDER BY dibuat_pada ASC',
            [orderId]
        );
        const [pembayaran] = await pool.query(`
            SELECT pmb.jenis, pmb.jumlah, pmb.status, pmb.nomor_invoice, pmb.dibuat_pada 
            FROM pembayaran pmb
            JOIN invoice inv ON pmb.nomor_invoice = inv.nomor_invoice
            WHERE inv.pesanan_id = ? 
            ORDER BY pmb.dibuat_pada DESC
        `, [orderId]);
        const [pengiriman] = await pool.query(
            'SELECT nomor_surat_jalan, file_surat_jalan, hasil_uji_slump, selesai_bongkar_pada FROM pengiriman WHERE pesanan_id = ? LIMIT 1',
            [orderId]
        );

        let truk = [];
        if (pengiriman.length > 0) {
            const [dk] = await pool.query(`
                SELECT dk.no_polisi, dk.volume_muatan_m3, dk.status, dk.berangkat_pada, dk.tiba_pada,
                       k.nama_pengemudi, k.no_hp_pengemudi
                FROM detail_kendaraan_kirim dk
                JOIN kendaraan k ON dk.no_polisi = k.no_polisi
                WHERE dk.pesanan_id = ?
            `, [orderId]);
            truk = dk;
        }

        // Hitung total di aplikasi agar sinkron dengan dashboard admin
        const [param] = await pool.query("SELECT nilai FROM parameter_sistem WHERE kunci = 'biaya_pompa'");
        const biayaPompa = param.length > 0 ? parseFloat(param[0].nilai) : 500000;
        const total_harga = hitungTotal(pesanan.harga_snapshot_per_m3, pesanan.volume_m3, pesanan.perlu_pompa, biayaPompa, pesanan.tambahan_obat_liter);

        // Ambil detail tagihan kolektif jika pesanan ini masuk ke tagihan kolektif (khusus tempo B2B)
        let tagihan_kolektif = null;
        if (pesanan.nomor_kolektif) {
            const [tkRows] = await pool.query(
                'SELECT nomor_kolektif, periode_bulan, grand_total, status, dibuat_pada FROM tagihan_kolektif WHERE nomor_kolektif = ?',
                [pesanan.nomor_kolektif]
            );
            if (tkRows.length > 0) tagihan_kolektif = tkRows[0];
        }

        res.json({
            ...pesanan,
            total_harga,
            log_status: logs,
            pembayaran,
            pengiriman: pengiriman.length > 0 ? { ...pengiriman[0], truk } : null,
            tagihan_kolektif,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET public history by phone ──────────────────────────────────────────────
router.get('/publik/riwayat/:no_hp', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status, p.volume_m3, p.dibuat_pada,
                   lp.nama_lokasi
            FROM pesanan p
            LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE pl.no_hp = ?
            ORDER BY p.dibuat_pada DESC
        `, [req.params.no_hp]);
        if (rows.length === 0) return res.status(404).json({ message: 'Tidak ada riwayat pesanan.' });
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── GET public tracking by NPWP (B2B) ───────────────────────────────────────
// Mengembalikan: info pelanggan, semua order, & tagihan kolektif (tanpa autentikasi)
router.get('/publik/by-npwp/:npwp', async (req, res) => {
    try {
        const npwpRaw = req.params.npwp.trim();
        // Bersihkan hanya digit — untuk perbandingan dengan DB (apapun format simpan)
        const npwpDigits = npwpRaw.replace(/[.\-\s]/g, '');

        // Cari pelanggan — bandingkan digit-only dari kedua sisi (DB bisa simpan '12.345.678.9-...' ATAU '123456789...')
        const [pelangganRows] = await pool.query(
            `SELECT id, nama, nama_perusahaan, tipe, no_hp, npwp 
             FROM pelanggan 
             WHERE REPLACE(REPLACE(REPLACE(COALESCE(npwp,''), '.', ''), '-', ''), ' ', '') = ?
             LIMIT 1`,
            [npwpDigits]
        );

        if (pelangganRows.length === 0) {
            return res.status(404).json({ message: 'NPWP tidak terdaftar di sistem. Hubungi Admin Sales.' });
        }

        const pelanggan = pelangganRows[0];

        // Ambil semua order pelanggan ini
        const [orders] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status, p.metode_bayar,
                   p.harga_snapshot_per_m3, p.volume_m3, p.perlu_pompa,
                   p.biaya_pompa_snapshot, p.dpp, p.ppn,
                   p.dibuat_pada, inv.nomor_kolektif,
                   mb.kode AS kode_mutu,
                   lp.nama_lokasi
            FROM pesanan p
            LEFT JOIN invoice inv ON inv.pesanan_id = p.id LEFT JOIN mutu_beton mb ON p.kode_mutu = mb.kode
            LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
            WHERE p.pelanggan_id = ?
            ORDER BY p.dibuat_pada DESC
        `, [pelanggan.id]);

        // Ambil semua tagihan kolektif pelanggan ini
        const [tagihanKolektif] = await pool.query(`
            SELECT nomor_kolektif, nomor_kolektif AS nomor_invoice, periode_bulan, grand_total, status, dibuat_pada
            FROM tagihan_kolektif
            WHERE pelanggan_id = ?
            ORDER BY dibuat_pada DESC
        `, [pelanggan.id]);

        res.json({
            pelanggan: {
                nama: pelanggan.nama,
                perusahaan: pelanggan.nama_perusahaan,
                tipe: pelanggan.tipe,
                npwp: pelanggan.npwp,
            },
            orders,
            tagihanKolektif,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ── POST upload bukti pembayaran (publik) ────────────────────────────────────
const upload = require('../middleware/upload');
router.post('/publik/:id/bayar', upload.single('document'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'File bukti wajib diunggah' });
        const { jenis } = req.body; // 'dp' | 'tunai' | 'pelunasan'
        const pesananId = req.params.id;
        const fileUrl   = `/uploads/${req.file.filename}`;

        const [rows] = await pool.query('SELECT * FROM pesanan WHERE id = ?', [pesananId]);
        if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        const pesanan = rows[0];

        // Validasi jenis
        const jenisValid = ['dp', 'tunai', 'pelunasan'];
        if (!jenisValid.includes(jenis)) return res.status(400).json({ message: 'Jenis pembayaran tidak valid' });
        if (jenis === 'tunai' && pesanan.metode_bayar !== 'tunai')
            return res.status(400).json({ message: 'Pesanan ini bukan metode tunai' });
        if (jenis === 'dp' && pesanan.metode_bayar !== 'termin')
            return res.status(400).json({ message: 'Pesanan ini bukan metode termin' });

        // Hitung jumlah
        const [param] = await pool.query("SELECT nilai FROM parameter_sistem WHERE kunci = 'biaya_pompa'");
        const biayaPompa = param.length > 0 ? parseFloat(param[0].nilai) : 500000;
        const totalHarga = hitungTotal(pesanan.harga_snapshot_per_m3, pesanan.volume_m3, pesanan.perlu_pompa, biayaPompa, pesanan.tambahan_obat_liter);

        let jumlah    = 0;
        let newStatus = '';
        if (jenis === 'dp') {
            jumlah    = parseFloat(pesanan.dp_jumlah);
            newStatus = 'review_pembayaran';
        } else if (jenis === 'tunai') {
            jumlah    = totalHarga;
            newStatus = 'review_pembayaran';
        } else {
            jumlah    = totalHarga - parseFloat(pesanan.dp_jumlah);
            newStatus = 'review_pelunasan';
        }

        if (jumlah <= 0) return res.status(400).json({ message: 'Jumlah pembayaran tidak valid. Hubungi Admin Sales.' });

        // Ambil nomor_invoice dari tabel invoice berdasarkan pesanan_id
        const [invRows] = await pool.query('SELECT nomor_invoice, grand_total, sisa_tagihan FROM invoice WHERE pesanan_id = ?', [pesananId]);
        if (invRows.length === 0) return res.status(400).json({ message: 'Invoice belum terbuat untuk pesanan ini. Hubungi Admin.' });
        const inv = invRows[0];

        // Generate nomor kwitansi unik
        const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,'');
        const randStr = Math.floor(1000 + Math.random() * 9000);
        const nomorKwitansi = `PAY-${dateStr}-${randStr}`;

        await pool.query(
            'INSERT INTO pembayaran (nomor_kwitansi, nomor_invoice, jenis, jumlah, file_bukti, status) VALUES (?, ?, ?, ?, ?, ?)',
            [nomorKwitansi, inv.nomor_invoice, jenis, jumlah, fileUrl, 'menunggu_review']
        );
        await pool.query("UPDATE pesanan SET status = ? WHERE id = ?", [newStatus, pesananId]);
        await logStatus(pesananId, pesanan.status, newStatus, null, 'Customer upload bukti bayar');

        res.status(201).json({ message: 'Bukti pembayaran berhasil diunggah' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
