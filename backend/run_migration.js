require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');

async function run() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'pmb_readymix',
        multipleStatements: true
    });
    try {
        const sql = fs.readFileSync('migrate_pkp.sql', 'utf8');
        await pool.query(sql);
        console.log("Migration successful!");
    } catch(e) {
        console.error(e);
    } finally {
        process.exit();
    }
}
run();
