const mysql = require('mysql2/promise');
require('dotenv').config();

const schemaFix = `
-- 1. Create purchase_requests if missing
CREATE TABLE IF NOT EXISTS purchase_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    requested_by INT,
    item_name VARCHAR(100) NOT NULL,
    quantity DECIMAL(15,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, approved, rejected, received
    approved_by INT,
    received_quantity DECIMAL(15,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 2. Create order_documents if missing
CREATE TABLE IF NOT EXISTS order_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(20) NOT NULL,
    type VARCHAR(50) NOT NULL, -- invoice, surat_jalan, lab_test
    file_url VARCHAR(255) NOT NULL,
    uploaded_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
);
`;

async function applyFix() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'readymix_db',
        multipleStatements: true
    });

    try {
        await connection.query(schemaFix);
        console.log('Database fix applied successfully.');
    } catch (err) {
        console.error('Error applying fix:', err.message);
    } finally {
        await connection.end();
    }
}

applyFix();
