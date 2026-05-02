const express = require('express');
const router  = express.Router();
const pool    = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
    try {
        const peran = req.user.peran;
        const uname = req.user.username;
        let data    = {};

        // Helper untuk mempermudah query satu nilai (COUNT/SUM)
        const getSingleValue = async (query, params = []) => {
            const [rows] = await pool.query(query, params);
            if (rows && rows[0]) {
                const firstKey = Object.keys(rows[0])[0];
                return rows[0][firstKey];
            }
            return 0;
        };

        // Helper: ambil biaya pompa dari parameter_sistem
        const biayaPompa = await getSingleValue("SELECT CAST(nilai AS DECIMAL(15,2)) FROM parameter_sistem WHERE kunci = 'biaya_pompa'") || 500000;

        // ════════════════════════════════════════════════
        //  SUPER ADMIN
        // ════════════════════════════════════════════════
        if (peran === 'super_admin') {
            const total_orders       = await getSingleValue("SELECT COUNT(*) FROM pesanan");
            const active_orders      = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status NOT IN ('selesai','dibatalkan')");
            const completed          = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status = 'selesai'");
            const monthly_orders     = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE MONTH(dibuat_pada)=MONTH(NOW()) AND YEAR(dibuat_pada)=YEAR(NOW())");

            // Revenue dari pembayaran yang disetujui
            const total_revenue      = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice JOIN pesanan p ON inv.pesanan_id = p.id WHERE pb.status='disetujui' AND p.status='selesai'");
            const monthly_revenue    = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb WHERE pb.status='disetujui' AND MONTH(pb.dibuat_pada)=MONTH(NOW()) AND YEAR(pb.dibuat_pada)=YEAR(NOW())");
            const last_month_revenue = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb WHERE pb.status='disetujui' AND MONTH(pb.dibuat_pada)=MONTH(DATE_SUB(NOW(), INTERVAL 1 MONTH)) AND YEAR(pb.dibuat_pada)=YEAR(DATE_SUB(NOW(), INTERVAL 1 MONTH))");
 
            const total_piutang      = await getSingleValue(`
                SELECT SUM(inv.sisa_tagihan)
                FROM invoice inv
                JOIN pesanan p ON inv.pesanan_id = p.id
                WHERE p.status NOT IN ('selesai','dibatalkan')
            `);
 
            const total_volume       = await getSingleValue("SELECT SUM(volume_m3) FROM pesanan WHERE status='selesai'");
            const active_trucks      = await getSingleValue("SELECT COUNT(*) FROM kendaraan WHERE status='bertugas'");
            const total_trucks       = await getSingleValue("SELECT COUNT(*) FROM kendaraan");
 
            const [pipeline_raw]     = await pool.query("SELECT status, COUNT(*) AS count FROM pesanan GROUP BY status ORDER BY dibuat_pada ASC");
            const [top_customers]    = await pool.query(`
                SELECT pl.nama AS name, COUNT(p.id) AS order_count,
                       COALESCE(SUM(p.volume_m3),0) AS total_volume,
                       COALESCE(SUM(pb.jumlah),0) AS total_spent
                FROM pesanan p
                JOIN pelanggan pl ON p.pelanggan_id = pl.id
                LEFT JOIN invoice inv ON p.id = inv.pesanan_id
                LEFT JOIN pembayaran pb ON inv.nomor_invoice = pb.nomor_invoice AND pb.status = 'disetujui'
                WHERE p.status = 'selesai'
                GROUP BY p.pelanggan_id, pl.nama ORDER BY total_spent DESC LIMIT 5
            `);
            const [inventory_items]  = await pool.query("SELECT nama AS id, nama AS item_name, stok_saat_ini AS quantity, satuan AS unit, stok_minimum AS min_stock_level FROM bahan_baku ORDER BY nama ASC");
            const [recent]           = await pool.query(`
                SELECT p.id, p.nama_proyek, p.status, p.volume_m3, p.kode_mutu,
                       p.harga_snapshot_per_m3, p.dibuat_pada,
                       pl.nama AS nama_pelanggan
                FROM pesanan p LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
                ORDER BY p.dibuat_pada DESC LIMIT 10
            `);

            data = {
                summary: { total_orders, active_orders, completed, monthly_orders, total_revenue, monthly_revenue, last_month_revenue, total_piutang, total_volume, active_trucks, total_trucks },
                pipeline: pipeline_raw,
                top_customers,
                inventory_items,
                recent
            };

        // ════════════════════════════════════════════════
        //  OWNER — ringkasan bisnis, tidak menjalankan proses
        // ════════════════════════════════════════════════
        } else if (peran === 'owner') {
            const total_orders        = await getSingleValue("SELECT COUNT(*) FROM pesanan");
            const active_orders       = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status NOT IN ('selesai','dibatalkan')");
            const completed           = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status = 'selesai'");
            const monthly_orders      = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE MONTH(dibuat_pada)=MONTH(NOW()) AND YEAR(dibuat_pada)=YEAR(NOW())");
            const total_revenue       = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice JOIN pesanan p ON inv.pesanan_id = p.id WHERE pb.status='disetujui' AND p.status='selesai'");
            const monthly_revenue     = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb WHERE pb.status='disetujui' AND MONTH(pb.dibuat_pada)=MONTH(NOW()) AND YEAR(pb.dibuat_pada)=YEAR(NOW())");
            const last_month_revenue  = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb WHERE pb.status='disetujui' AND MONTH(pb.dibuat_pada)=MONTH(DATE_SUB(NOW(), INTERVAL 1 MONTH)) AND YEAR(pb.dibuat_pada)=YEAR(DATE_SUB(NOW(), INTERVAL 1 MONTH))");
            const total_customers     = await getSingleValue("SELECT COUNT(*) FROM pelanggan");
            const new_customers_month = await getSingleValue("SELECT COUNT(*) FROM pelanggan WHERE MONTH(dibuat_pada)=MONTH(NOW()) AND YEAR(dibuat_pada)=YEAR(NOW())");
            const total_volume        = await getSingleValue("SELECT SUM(volume_m3) FROM pesanan WHERE status='selesai'");
            const pending_survey      = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='menunggu_survei'");
            const pending_payment     = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status IN ('menunggu_pembayaran','review_pembayaran')");
 
            const total_piutang       = await getSingleValue(`
                SELECT SUM(inv.sisa_tagihan)
                FROM invoice inv
                JOIN pesanan p ON inv.pesanan_id = p.id
                WHERE p.status NOT IN ('selesai','dibatalkan')
            `);

            // Revenue 6 bulan terakhir (tren)
            const [revenue_trend] = await pool.query(`
                SELECT DATE_FORMAT(pb.dibuat_pada, '%Y-%m') AS bulan,
                       SUM(pb.jumlah) AS total
                FROM pembayaran pb
                WHERE pb.status = 'disetujui'
                  AND pb.dibuat_pada >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
                GROUP BY DATE_FORMAT(pb.dibuat_pada, '%Y-%m')
                ORDER BY bulan ASC
            `);

            const [top_customers] = await pool.query(`
                SELECT pl.nama AS name,
                       pl.nama_perusahaan, pl.tipe,
                       COUNT(p.id) AS order_count,
                       COALESCE(SUM(p.volume_m3),0) AS total_volume,
                       COALESCE(SUM(pb.jumlah),0) AS total_spent
                FROM pesanan p
                JOIN pelanggan pl ON p.pelanggan_id = pl.id
                LEFT JOIN invoice inv ON p.id = inv.pesanan_id
                LEFT JOIN pembayaran pb ON inv.nomor_invoice = pb.nomor_invoice AND pb.status = 'disetujui'
                WHERE p.status='selesai'
                GROUP BY p.pelanggan_id, pl.nama, pl.nama_perusahaan, pl.tipe
                ORDER BY total_spent DESC LIMIT 5
            `);

            // Mutu paling banyak dipesan
            const [popular_grades] = await pool.query(`
                SELECT kode_mutu, COUNT(*) AS count, SUM(volume_m3) AS total_vol
                FROM pesanan WHERE status = 'selesai'
                GROUP BY kode_mutu ORDER BY count DESC LIMIT 5
            `);

            const [pipeline_raw] = await pool.query("SELECT status, COUNT(*) AS count FROM pesanan GROUP BY status");

            data = {
                summary: {
                    total_orders, active_orders, completed, monthly_orders,
                    total_revenue, monthly_revenue, last_month_revenue,
                    total_customers, new_customers_month,
                    total_volume, total_piutang,
                    pending_survey, pending_payment
                },
                revenue_trend,
                top_customers,
                popular_grades,
                pipeline: pipeline_raw,
            };

        // ════════════════════════════════════════════════
        //  ADMIN SALES
        // ════════════════════════════════════════════════
        } else if (peran === 'admin_sales') {
            const total_orders    = await getSingleValue("SELECT COUNT(*) FROM pesanan");
            const active_orders   = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status NOT IN ('selesai','dibatalkan')");
            const completed       = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='selesai'");
            const monthly_orders  = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE MONTH(dibuat_pada)=MONTH(NOW()) AND YEAR(dibuat_pada)=YEAR(NOW())");
            const monthly_revenue = await getSingleValue("SELECT SUM(pb.jumlah) FROM pembayaran pb WHERE pb.status='disetujui' AND MONTH(pb.dibuat_pada)=MONTH(NOW()) AND YEAR(pb.dibuat_pada)=YEAR(NOW())");
            const total_volume    = await getSingleValue("SELECT SUM(volume_m3) FROM pesanan WHERE status='selesai'");
            const total_customers = await getSingleValue("SELECT COUNT(*) FROM pelanggan");

            const [recent]        = await pool.query(`
                SELECT p.id, p.nama_proyek, p.status, p.volume_m3, p.kode_mutu, p.dibuat_pada,
                       pl.nama AS nama_pelanggan
                FROM pesanan p LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
                ORDER BY p.dibuat_pada DESC LIMIT 8
            `);

            const pipeline = [
                { label: 'Survei',         count: await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='menunggu_survei'"),    color: '#6b7280' },
                { label: 'Menunggu Bayar', count: await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='menunggu_pembayaran'"), color: '#f59e0b' },
                { label: 'Produksi',       count: await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='sedang_produksi'"),     color: '#3b82f6' },
                { label: 'Pengiriman',     count: await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='sedang_kirim'"),        color: '#8b5cf6' },
                { label: 'Selesai',        count: await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='selesai'"),             color: '#22c55e' },
            ];

            data = {
                summary: { total_orders, active_orders, completed, total_volume, monthly_revenue, monthly_orders, total_customers },
                pipeline,
                recent
            };

        // ════════════════════════════════════════════════
        //  ADMIN KEUANGAN
        // ════════════════════════════════════════════════
        } else if (peran === 'admin_keuangan') {
            const total_revenue   = await getSingleValue("SELECT SUM(jumlah) FROM pembayaran WHERE status='disetujui'");
            const monthly_income  = await getSingleValue("SELECT SUM(jumlah) FROM pembayaran WHERE status='disetujui' AND MONTH(dibuat_pada)=MONTH(NOW()) AND YEAR(dibuat_pada)=YEAR(NOW())");
            const pending_verif   = await getSingleValue("SELECT (SELECT COUNT(*) FROM pembayaran WHERE status='menunggu_review') + (SELECT COUNT(*) FROM pesanan WHERE status='menunggu_konfirmasi_selesai') + (SELECT COUNT(*) FROM tagihan_kolektif WHERE status='review_pembayaran')");
            const unpaid_invoices = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status IN ('menunggu_pembayaran','menunggu_pelunasan','review_pelunasan')");

            const total_piutang   = await getSingleValue(`
                SELECT SUM(inv.sisa_tagihan)
                FROM invoice inv
                JOIN pesanan p ON inv.pesanan_id = p.id
                WHERE p.status NOT IN ('selesai','dibatalkan','menunggu_survei')
            `);

            const [action_orders] = await pool.query(`
                (SELECT p.id, p.nama_proyek, p.status, p.metode_bayar, pl.nama AS nama_pelanggan,
                       (SELECT SUM(pb.jumlah) FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice WHERE inv.pesanan_id = p.id AND pb.status='menunggu_review') AS tagihan_pending,
                       p.diperbarui_pada
                FROM pesanan p JOIN pelanggan pl ON p.pelanggan_id = pl.id
                WHERE p.status IN ('review_pembayaran','menunggu_pelunasan','review_pelunasan','menunggu_konfirmasi_selesai')
                )
                UNION ALL
                (SELECT tk.nomor_kolektif AS id, CONCAT('Tagihan Kolektif: ', tk.periode_bulan) AS nama_proyek, tk.status, 'tempo' AS metode_bayar, pl.nama AS nama_pelanggan,
                       tk.grand_total AS tagihan_pending, tk.dibuat_pada AS diperbarui_pada
                FROM tagihan_kolektif tk JOIN pelanggan pl ON tk.pelanggan_id = pl.id
                WHERE tk.status = 'review_pembayaran'
                )
                ORDER BY diperbarui_pada DESC LIMIT 10
            `);

            const [recent_invoices] = await pool.query(`
                SELECT pb.nomor_kwitansi, pb.jenis, pb.jumlah, pb.status, pb.dibuat_pada,
                       p.nama_proyek, pl.nama AS nama_pelanggan
                FROM pembayaran pb
                JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice
                JOIN pesanan p ON inv.pesanan_id = p.id
                JOIN pelanggan pl ON p.pelanggan_id = pl.id
                ORDER BY pb.dibuat_pada DESC LIMIT 6
            `);

            data = {
                summary: { total_revenue, monthly_income, total_piutang, unpaid_invoices, pending_verif },
                action_orders,
                recent_invoices
            };

        // ════════════════════════════════════════════════
        //  TIM PRODUKSI
        // ════════════════════════════════════════════════
        } else if (peran === 'tim_produksi') {
            const in_production     = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='sedang_produksi'");
            const in_delivery       = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='sedang_kirim'");
            const accepted          = await getSingleValue("SELECT COUNT(*) FROM pesanan WHERE status='antrian_produksi'");
            const total_volume_prod = await getSingleValue("SELECT SUM(volume_m3) FROM pesanan WHERE status='sedang_produksi'");

            const [inventory_items] = await pool.query("SELECT nama AS id, nama AS item_name, stok_saat_ini AS quantity, satuan AS unit, stok_minimum AS min_stock_level FROM bahan_baku ORDER BY nama ASC");

            const active_trucks     = await getSingleValue("SELECT COUNT(*) FROM kendaraan WHERE status='bertugas'");
            const total_trucks      = await getSingleValue("SELECT COUNT(*) FROM kendaraan");
            const [fleet_list]      = await pool.query("SELECT no_polisi, jenis, kapasitas_m3, status, nama_pengemudi FROM kendaraan ORDER BY status ASC LIMIT 8");

            // Status 'menunggu' adalah status pending baru untuk pengajuan stok
            const pending_pr        = await getSingleValue("SELECT COUNT(*) FROM pengajuan_stok WHERE status IN ('menunggu','disetujui','menunggu_tiba')");

            const [queue_orders]    = await pool.query(`
                SELECT p.id, p.nama_proyek, p.volume_m3, p.kode_mutu, pl.nama AS nama_pelanggan
                FROM pesanan p JOIN pelanggan pl ON p.pelanggan_id = pl.id
                WHERE p.status IN ('antrian_produksi','sedang_produksi')
                ORDER BY p.diperbarui_pada DESC LIMIT 6
            `);

            data = {
                summary: { in_production, in_delivery, accepted, total_volume_prod, active_trucks, total_trucks, pending_pr },
                inventory_items,
                fleet_list,
                queue_orders
            };

        // ════════════════════════════════════════════════
        //  TIM LAPANGAN
        // ════════════════════════════════════════════════
        } else if (peran === 'tim_lapangan') {
            const [active_tasks]    = await pool.query(`
                SELECT p.id, p.nama_proyek, p.volume_m3, p.kode_mutu,
                       lp.nama_lokasi, lp.alamat_lengkap,
                       pl.nama AS nama_pelanggan,
                       pg.nomor_surat_jalan
                FROM pengiriman pg
                JOIN pesanan p ON pg.pesanan_id = p.id
                JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
                JOIN pelanggan pl ON p.pelanggan_id = pl.id
                WHERE pg.pic_lapangan = ? AND p.status = 'sedang_kirim'
                ORDER BY pg.dibuat_pada DESC
            `, [uname]);

            const [history]         = await pool.query(`
                SELECT p.id, p.nama_proyek, p.volume_m3, p.status, p.diperbarui_pada,
                       lp.nama_lokasi
                FROM pengiriman pg
                JOIN pesanan p ON pg.pesanan_id = p.id
                JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
                WHERE pg.pic_lapangan = ? AND p.status IN ('menunggu_pelunasan','selesai')
                ORDER BY p.diperbarui_pada DESC LIMIT 5
            `, [uname]);

            const total_done        = await getSingleValue(`
                SELECT COUNT(DISTINCT pg.pesanan_id)
                FROM pengiriman pg JOIN pesanan p ON pg.pesanan_id = p.id
                WHERE pg.pic_lapangan = ? AND p.status IN ('menunggu_pelunasan','selesai')
            `, [uname]);

            data = {
                summary: { active_count: active_tasks.length, total_done },
                active_tasks,
                history
            };
        }

        res.json(data);
    } catch (err) {
        console.error('Dashboard error:', err);
        res.status(500).json({ message: 'Server error pada dashboard' });
    }
});

module.exports = router;
