const mysql = require('mysql2/promise');

async function run() {
    try {
        const con = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
        await con.query("ALTER TABLE pengguna MODIFY COLUMN peran ENUM('super_admin','admin_sales','admin_keuangan','tim_produksi','tim_lapangan','owner') NOT NULL");
        await con.query("UPDATE pengguna SET peran = 'owner' WHERE username = 'owner'");
        console.log("ENUM updated and owner role set successfully.");
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
}
run();
