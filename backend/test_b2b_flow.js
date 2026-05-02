const mysql = require('mysql2/promise');

async function runTest() {
    console.log("=== MEMULAI TEST B2B PKP FLOW ===");
    const pool = await mysql.createConnection({
        host: 'localhost', user: 'root', password: '', database: 'pmb_readymix'
    });

    try {
        // 1. Ambil admin sales & admin keuangan untuk simulasi
        const [users] = await pool.query("SELECT username FROM pengguna WHERE peran = 'admin_sales' LIMIT 1");
        const adminSales = users[0].username;
        
        const no_hp = '0899' + Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
        const npwp = '12.345.678.9-' + Math.floor(Math.random() * 1000).toString().padStart(3, '0') + '.000';

        
        const [resCust] = await pool.query(
            "INSERT INTO pelanggan (nama, tipe, nama_perusahaan, no_hp, npwp) VALUES (?, ?, ?, ?, ?)",
            ['Bpk Budi', 'perusahaan', 'PT Test B2B', no_hp, npwp]
        );
        const pelangganId = resCust.insertId;
        console.log(`[1] Pelanggan B2B berhasil dibuat (ID: ${pelangganId})`);

        // 3. Buat Lokasi Proyek
        const [resLokasi] = await pool.query(
            "INSERT INTO lokasi_proyek (pelanggan_id, nama_lokasi, alamat_lengkap) VALUES (?, ?, ?)",
            [pelangganId, 'Proyek Gedung A', 'Jl. Gedung A']
        );
        const lokasiId = resLokasi.insertId;

        // 4. Buat 2 Pesanan dengan metode 'tempo'
        const baseOrder = {
            pelanggan_id: pelangganId,
            lokasi_id: lokasiId,
            metode_bayar: 'tempo',
            status: 'menunggu_pelunasan', // Langsung bypass status untuk test
            dpp: 5000000,
            ppn_persentase: 11,
            ppn: 550000,
            dibuat_oleh: adminSales
        };

        const orderId1 = 'ORD-TEST-' + Math.floor(Math.random()*10000);
        const orderId2 = 'ORD-TEST-' + Math.floor(Math.random()*10000) + 1;
        const [resOrder1] = await pool.query(
            "INSERT INTO pesanan (id, pelanggan_id, lokasi_id, metode_bayar, status, dpp, ppn_persentase, ppn, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [orderId1, baseOrder.pelanggan_id, baseOrder.lokasi_id, baseOrder.metode_bayar, baseOrder.status, baseOrder.dpp, baseOrder.ppn_persentase, baseOrder.ppn, baseOrder.dibuat_oleh]
        );
        
        const [resOrder2] = await pool.query(
            "INSERT INTO pesanan (id, pelanggan_id, lokasi_id, metode_bayar, status, dpp, ppn_persentase, ppn, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [orderId2, baseOrder.pelanggan_id, baseOrder.lokasi_id, baseOrder.metode_bayar, baseOrder.status, 7000000, 11, 770000, baseOrder.dibuat_oleh]
        );
        console.log(`[2] Dua pesanan dengan metode 'tempo' berhasil dibuat dan status 'menunggu_pelunasan' (${orderId1} & ${orderId2})`);

        // 5. Cek API Logika (Available Orders)
        const [availableOrders] = await pool.query(`
            SELECT p.id, p.dpp, p.ppn, p.status, (p.dpp + p.ppn) as total_harga
            FROM pesanan p
            WHERE p.pelanggan_id = ? AND p.metode_bayar = 'tempo' AND p.status = 'menunggu_pelunasan' AND p.tagihan_kolektif_id IS NULL
        `, [pelangganId]);
        
        console.log(`[3] Order yang tersedia untuk ditagih (Tagihan Kolektif): ${availableOrders.length} pesanan`);

        // 6. Generate Tagihan Kolektif
        const orderIds = availableOrders.map(o => o.id);
        const totalDPP = availableOrders.reduce((sum, o) => sum + parseFloat(o.dpp), 0);
        const totalPPN = availableOrders.reduce((sum, o) => sum + parseFloat(o.ppn), 0);
        const grandTotal = availableOrders.reduce((sum, o) => sum + parseFloat(o.total_harga), 0);

        const d = new Date();
        const invoiceId = 'INV-' + d.getFullYear() + (d.getMonth() + 1).toString().padStart(2, '0') + '-' + Math.floor(Math.random()*1000).toString().padStart(3,'0');

        const [resInv] = await pool.query(
            "INSERT INTO tagihan_kolektif (nomor_invoice, pelanggan_id, lokasi_id, periode_bulan, total_dpp, total_ppn, grand_total, status, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?)",
            [invoiceId, pelangganId, lokasiId, '2026-04-01', totalDPP, totalPPN, grandTotal, adminSales]
        );
        const tkId = resInv.insertId;

        // Update pesanan ke Tagihan Kolektif ini
        await pool.query(
            `UPDATE pesanan SET tagihan_kolektif_id = ? WHERE id IN (?)`,
            [tkId, orderIds]
        );

        console.log(`[4] Tagihan Kolektif B2B berhasil digenerate!`);
        console.log(`    - Invoice ID : ${invoiceId}`);
        console.log(`    - Total DPP  : Rp ${totalDPP.toLocaleString('id-ID')}`);
        console.log(`    - Total PPN  : Rp ${totalPPN.toLocaleString('id-ID')}`);
        console.log(`    - Total Bayar: Rp ${grandTotal.toLocaleString('id-ID')}`);
        
        // 7. Bersihkan (Opsional, tapi kita biarkan saja sebagai data test di DB atau hapus)
        console.log("=== TEST SELESAI DENGAN SUKSES ===");
        
    } catch (e) {
        console.error("TEST GAGAL:", e);
    } finally {
        await pool.end();
    }
}

runTest();
