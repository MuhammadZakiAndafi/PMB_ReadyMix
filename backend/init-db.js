const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initDB() {
    try {
        console.log("Connecting to MySQL server...");
        // initial connection without db to create db if not exists
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            multipleStatements: true
        });

        const schemaFile = path.join(__dirname, 'schema.sql');
        const sql = fs.readFileSync(schemaFile, 'utf8');

        console.log("Executing schema setup...");
        await connection.query(sql);

        console.log("Database and tables successfully initialized!");
        await connection.end();
    } catch (err) {
        console.error("Failed to initialize database:", err.message);
        if (err.code === 'ECONNREFUSED') {
            console.error("=> Please make sure your MySQL server (e.g. XAMPP) is running on port 3306.");
        }
    }
}

initDB();
