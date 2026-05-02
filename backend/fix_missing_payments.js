const pool = require('./config/database');
async function fix() {
    try {
        await pool.query("INSERT INTO pembayaran (nomor_kwitansi, nomor_invoice, jenis, jumlah, file_bukti, status) VALUES (?, ?, ?, ?, ?, ?)", 
            ['FIX-001', 'INV-ORD-20260430-0002', 'tunai', 12987000, '/uploads/dummy_bukti.jpg', 'menunggu_review']);
        
        await pool.query("INSERT INTO pembayaran (nomor_kwitansi, nomor_invoice, jenis, jumlah, file_bukti, status) VALUES (?, ?, ?, ?, ?, ?)", 
            ['FIX-002', 'INV-ORD-20260430-0007', 'pelunasan', 27417000, '/uploads/dummy_bukti.jpg', 'menunggu_review']);
            
        await pool.query("INSERT INTO pembayaran (nomor_kwitansi, nomor_invoice, jenis, jumlah, file_bukti, status) VALUES (?, ?, ?, ?, ?, ?)", 
            ['FIX-003', 'INV-ORD-20260430-0012', 'dp', 10000000, '/uploads/dummy_bukti.jpg', 'menunggu_review']);
            
        console.log('Successfully restored missing payments');
    } catch (err) {
        console.error('Error fixing payments:', err);
    } finally {
        await pool.end();
    }
}
fix();
