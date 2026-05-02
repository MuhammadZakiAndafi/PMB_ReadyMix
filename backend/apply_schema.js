const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
    console.log("Starting DB migration...");
    // Connect WITHOUT specifying database so we can drop it safely
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    });

    try {
        console.log("Backing up 'pengguna' table data...");
        let users = [];
        try {
            // Explicitly use the database for backup
            await connection.query('USE pmb_readymix;');
            const [rows] = await connection.query('SELECT * FROM pengguna');
            users = rows;
            console.log(`Saved ${users.length} users.`);
        } catch (e) {
            console.log("Could not fetch users (maybe table doesn't exist yet).");
        }

        console.log("Reading pmb_readymix_new.sql...");
        const sql = fs.readFileSync('pmb_readymix_new.sql', 'utf8');
        
        console.log("Applying pmb_readymix_new.sql (this will drop and recreate the DB)...");
        await connection.query(sql);
        console.log("Schema applied successfully.");

        if (users.length > 0) {
            console.log("Restoring 'pengguna' data...");
            await connection.query('USE pmb_readymix;');
            // Remove seed data inserted by the SQL script
            await connection.query('DELETE FROM pengguna'); 
            
            for (const u of users) {
                const query = `
                    INSERT INTO pengguna (username, nama_lengkap, password_hash, peran, no_hp, aktif, login_terakhir, dibuat_pada)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `;
                await connection.query(query, [
                    u.username, u.nama_lengkap, u.password_hash, u.peran, u.no_hp, u.aktif, u.login_terakhir, u.dibuat_pada
                ]);
            }
            console.log(`Restored ${users.length} users successfully.`);
        }
        console.log("All done!");
    } catch (err) {
        console.error("Error:", err);
    } finally {
        await connection.end();
    }
}

run();
