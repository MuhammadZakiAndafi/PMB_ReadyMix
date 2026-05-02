const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    const connection = await mysql.createConnection({
        host:     process.env.DB_HOST     || 'localhost',
        user:     process.env.DB_USER     || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME     || 'readymix_db'
    });

    try {
        console.log('🔧 Migrasi tabel purchase_requests...');

        // Tambah kolom unit (jika belum ada)
        await connection.query(`
            ALTER TABLE purchase_requests
            ADD COLUMN IF NOT EXISTS unit VARCHAR(50) NULL AFTER quantity
        `);
        console.log('  ✅ Kolom unit OK');

        // Pastikan kolom lain juga ada (idempoten)
        await connection.query(`
            ALTER TABLE purchase_requests
            ADD COLUMN IF NOT EXISTS total_cost   DECIMAL(15,2) NULL AFTER unit,
            ADD COLUMN IF NOT EXISTS vendor_name  VARCHAR(255)  NULL AFTER total_cost,
            ADD COLUMN IF NOT EXISTS notes        TEXT          NULL AFTER vendor_name,
            ADD COLUMN IF NOT EXISTS received_quantity DECIMAL(12,3) NULL AFTER notes,
            ADD COLUMN IF NOT EXISTS approved_by  INT           NULL AFTER received_quantity
        `);
        console.log('  ✅ Semua kolom purchase_requests OK');

        // Isi kolom unit dari tabel materials untuk data lama
        await connection.query(`
            UPDATE purchase_requests pr
            JOIN materials m ON pr.item_name = m.item_name
            SET pr.unit = m.unit
            WHERE pr.unit IS NULL OR pr.unit = ''
        `);
        console.log('  ✅ Kolom unit diisi dari data materials');

        console.log('\n✅ Migrasi selesai!');
    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        await connection.end();
    }
}

migrate();
