const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateDB() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'readymix_db'
    });

    try {
        console.log('Adding professional columns to purchase_requests...');
        await connection.query(`
            ALTER TABLE purchase_requests 
            ADD COLUMN IF NOT EXISTS total_cost DECIMAL(15,2) AFTER quantity,
            ADD COLUMN IF NOT EXISTS vendor_name VARCHAR(255) AFTER total_cost,
            ADD COLUMN IF NOT EXISTS notes TEXT AFTER vendor_name;
        `);
        console.log('Database updated successfully.');
    } catch (err) {
        console.error('Error updating DB:', err.message);
    } finally {
        await connection.end();
    }
}

updateDB();
