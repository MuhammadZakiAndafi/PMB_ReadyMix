const mysql = require('mysql2/promise');
require('dotenv').config();

async function debug() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'pmb_readymix',
    });

    try {
        const [users] = await pool.query("SELECT username, peran FROM pengguna");
        console.log("Users:", users);
        
        const [statuses] = await pool.query("SELECT DISTINCT status FROM pesanan");
        console.log("Order Statuses:", statuses);

        const [kStatus] = await pool.query("SELECT DISTINCT status FROM kendaraan");
        console.log("Vehicle Statuses:", kStatus);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

debug();
