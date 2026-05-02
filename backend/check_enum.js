const mysql = require('mysql2/promise');
async function run() {
    try {
        const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
        const [rows] = await conn.query("SHOW COLUMNS FROM pesanan LIKE 'status'");
        console.log(rows[0].Type);
        
        // Wait, if it doesn't have it, let's alter it right now!
        if (!rows[0].Type.includes('menunggu_konfirmasi_selesai')) {
            console.log("Altering ENUM...");
            await conn.query("ALTER TABLE pesanan MODIFY COLUMN status ENUM('menunggu_survei', 'menunggu_pembayaran', 'review_pembayaran', 'antrian_produksi', 'sedang_produksi', 'sedang_kirim', 'menunggu_pelunasan', 'review_pelunasan', 'menunggu_konfirmasi_selesai', 'selesai', 'dibatalkan') DEFAULT 'menunggu_survei'");
            console.log("ENUM altered successfully.");
        }
        await conn.end();
    } catch (e) {
        console.error(e);
    }
}
run();
