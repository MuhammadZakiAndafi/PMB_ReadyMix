const pool = require('./config/database');

async function testQueries() {
    console.log('=== Testing Fixed Finance Queries ===\n');

    try {
        // 1. Test: top_customers query (dashboard - super_admin/owner)
        console.log('1. Testing top_customers JOIN via invoice...');
        const [topCustomers] = await pool.query(`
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
        console.log(`   ✅ OK - ${topCustomers.length} pelanggan ditemukan`);

        // 2. Test: recent_invoices query (dashboard - admin_keuangan)
        console.log('2. Testing recent_invoices JOIN via invoice...');
        const [recentInvoices] = await pool.query(`
            SELECT pb.nomor_kwitansi, pb.jenis, pb.jumlah, pb.status, pb.dibuat_pada,
                   p.nama_proyek, pl.nama AS nama_pelanggan
            FROM pembayaran pb
            JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice
            JOIN pesanan p ON inv.pesanan_id = p.id
            JOIN pelanggan pl ON p.pelanggan_id = pl.id
            ORDER BY pb.dibuat_pada DESC LIMIT 6
        `);
        console.log(`   ✅ OK - ${recentInvoices.length} pembayaran terakhir ditemukan`);

        // 3. Test: pelanggan detail query
        console.log('3. Testing pelanggan detail with invoice JOIN...');
        const [pelangganList] = await pool.query('SELECT id FROM pelanggan LIMIT 1');
        if (pelangganList.length > 0) {
            const [pesanan] = await pool.query(`
                SELECT p.id, COALESCE(SUM(pb.jumlah), 0) AS total_terbayar
                FROM pesanan p
                LEFT JOIN lokasi_proyek lp ON p.lokasi_id = lp.id
                LEFT JOIN invoice inv ON p.id = inv.pesanan_id
                LEFT JOIN pembayaran pb ON inv.nomor_invoice = pb.nomor_invoice AND pb.status = 'disetujui'
                WHERE p.pelanggan_id = ?
                GROUP BY p.id
                ORDER BY p.dibuat_pada DESC
            `, [pelangganList[0].id]);
            console.log(`   ✅ OK - ${pesanan.length} pesanan untuk pelanggan id=${pelangganList[0].id}`);
        } else {
            console.log('   ⚠️  Tidak ada pelanggan di database, skip test ini');
        }

        // 4. Test: tagihan_kolektif query (LIST semua)
        console.log('4. Testing tagihan_kolektif list query...');
        const [tagihan] = await pool.query(`
            SELECT tk.*, pl.nama AS nama_pelanggan, pl.nama_perusahaan, lp.nama_lokasi
            FROM tagihan_kolektif tk
            LEFT JOIN pelanggan pl ON tk.pelanggan_id = pl.id
            LEFT JOIN lokasi_proyek lp ON tk.lokasi_id = lp.id
            ORDER BY tk.dibuat_pada DESC
        `);
        console.log(`   ✅ OK - ${tagihan.length} tagihan kolektif ditemukan`);
        if (tagihan.length > 0) {
            console.log(`   Sample nomor_kolektif: ${tagihan[0].nomor_kolektif}`);
        }

        // 5. Test: superadmin laporan penjualan
        console.log('5. Testing superadmin laporan penjualan subquery...');
        const [laporan] = await pool.query(`
            SELECT p.id, p.nama_proyek, p.status,
                   (SELECT SUM(pb.jumlah) FROM pembayaran pb JOIN invoice inv ON pb.nomor_invoice = inv.nomor_invoice WHERE inv.pesanan_id = p.id AND pb.status = 'disetujui') AS total_terbayar
            FROM pesanan p
            LEFT JOIN pelanggan pl ON p.pelanggan_id = pl.id
            ORDER BY p.dibuat_pada DESC LIMIT 5
        `);
        console.log(`   ✅ OK - ${laporan.length} baris laporan`);

        console.log('\n=== SEMUA QUERY BERHASIL ✅ ===');
    } catch (err) {
        console.error('\n❌ ERROR:', err.message);
        console.error('SQL:', err.sql || '');
    } finally {
        await pool.end();
    }
}

testQueries();
