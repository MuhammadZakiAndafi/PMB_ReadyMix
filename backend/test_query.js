const mysql = require('mysql2/promise');
async function test() {
    try {
        const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
        
        const pesanan_id = 'ORD-20260426-0001';
        
        try {
            await conn.query("UPDATE pesanan SET status = 'selesai' WHERE id = ?", [pesanan_id]);
            console.log("UPDATE pesanan success");
        } catch(e) {
            console.error("UPDATE pesanan error:", e);
        }

        try {
            await conn.query(
                'INSERT INTO log_status_pesanan (pesanan_id, status_dari, status_ke, diubah_oleh, keterangan) VALUES (?, ?, ?, ?, ?)',
                [pesanan_id, 'menunggu_konfirmasi_selesai', 'selesai', 'adminkeuangan', `Dikonfirmasi selesai oleh keuangan (termin)`]
            );
            console.log("INSERT log success");
        } catch(e) {
            console.error("INSERT log error:", e);
        }

        await conn.end();
    } catch (e) {
        console.error("Outer Error:", e);
    }
}
test();
