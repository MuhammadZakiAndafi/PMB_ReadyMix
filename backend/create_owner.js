const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function run() {
    try {
        const passwordHash = await bcrypt.hash('password123', 10);
        const con = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
        await con.query("UPDATE pengguna SET password_hash = ? WHERE username = 'owner'", [passwordHash]);
        console.log("Password set to password123");
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
}
run();
