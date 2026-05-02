const mysql = require('mysql2/promise');
require('dotenv').config();

async function check() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'readymix_db'
    });

    try {
        const [rows] = await connection.query('SHOW TABLES');
        console.log('Tables in ' + process.env.DB_NAME + ':');
        console.log(rows.map(r => Object.values(r)[0]).join(', '));
    } catch (err) {
        console.error('Error connecting to DB:', err.message);
    } finally {
        await connection.end();
    }
}

check();
