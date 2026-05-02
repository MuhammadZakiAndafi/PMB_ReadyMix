const mysql = require('mysql2/promise');

const ddl = `
CREATE DATABASE IF NOT EXISTS pmb_readymix_standard;
USE pmb_readymix_standard;

CREATE TABLE IF NOT EXISTS settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('super_admin', 'admin_sales', 'admin_keuangan', 'produksi', 'lapangan') NOT NULL,
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS concrete_grades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    grade_code VARCHAR(50) UNIQUE NOT NULL,
    price_per_m3 DECIMAL(15,2) NOT NULL,
    description VARCHAR(255),
    cement_kg DECIMAL(10,2) DEFAULT 0,
    sand_kg DECIMAL(10,2) DEFAULT 0,
    split_kg DECIMAL(10,2) DEFAULT 0,
    chemical_liter DECIMAL(10,2) DEFAULT 0,
    water_liter DECIMAL(10,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_name VARCHAR(100) NOT NULL,
    stock DECIMAL(15,2) DEFAULT 0,
    unit VARCHAR(20) NOT NULL,
    min_stock DECIMAL(15,2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(20) PRIMARY KEY,
    customer_id INT,
    project_name VARCHAR(255) NOT NULL,
    project_location TEXT NOT NULL,
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    distance_km DECIMAL(10,2) DEFAULT 0,
    concrete_grade_id INT,
    volume DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(15,2),
    need_survey BOOLEAN DEFAULT FALSE,
    need_lab_test BOOLEAN DEFAULT FALSE,
    need_slump_test BOOLEAN DEFAULT FALSE,
    need_pump BOOLEAN DEFAULT FALSE,
    extra_additive_liter DECIMAL(10,2) DEFAULT 0,
    payment_method ENUM('cash', 'termin') NOT NULL,
    dp_amount DECIMAL(15,2) DEFAULT 0,
    remaining_amount DECIMAL(15,2) DEFAULT 0,
    status ENUM(
        'pending_survey', 'pending_payment', 'payment_review', 
        'queued', 'in_production', 'in_delivery', 
        'pending_pelunasan', 'completed', 'cancelled'
    ) DEFAULT 'pending_survey',
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (concrete_grade_id) REFERENCES concrete_grades(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(20),
    status_to VARCHAR(50) NOT NULL,
    changed_by INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(20),
    payment_type ENUM('DP', 'PELUNASAN', 'CASH') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    proof_file_path VARCHAR(255),
    invoice_number VARCHAR(50) UNIQUE,
    invoice_file_path VARCHAR(255),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    verified_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS productions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(20),
    cement_used DECIMAL(10,2),
    sand_used DECIMAL(10,2),
    split_used DECIMAL(10,2),
    chemical_used DECIMAL(10,2),
    water_used DECIMAL(10,2),
    lab_result VARCHAR(255),
    lab_file_path VARCHAR(255),
    operator_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (operator_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    plate_number VARCHAR(20) UNIQUE NOT NULL,
    type VARCHAR(50) DEFAULT 'Mixer Standard',
    capacity DECIMAL(10,2) DEFAULT 7.0,
    driver_name VARCHAR(100),
    status ENUM('available', 'on_duty', 'maintenance') DEFAULT 'available'
);

CREATE TABLE IF NOT EXISTS deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(20),
    surat_jalan_number VARCHAR(50) UNIQUE NOT NULL,
    surat_jalan_file VARCHAR(255),
    pic_field_id INT,
    slump_test_value VARCHAR(50),
    slump_test_photo VARCHAR(255),
    departed_at DATETIME,
    arrived_at DATETIME,
    status ENUM('on_the_way', 'arrived', 'completed') DEFAULT 'on_the_way',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (pic_field_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS delivery_trucks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    delivery_id INT,
    vehicle_id INT,
    volume_carried DECIMAL(10,2),
    out_at DATETIME,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

CREATE TABLE IF NOT EXISTS stock_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    material_id INT,
    type ENUM('IN', 'OUT') NOT NULL,
    quantity DECIMAL(15,2) NOT NULL,
    reference_id VARCHAR(50),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE
);
`;

async function main() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        multipleStatements: true
    });

    try {
        await connection.query(ddl);
        
        const lucidQuery = `
            SELECT 'mysql' AS dbms,
                   t.TABLE_SCHEMA,
                   t.TABLE_NAME,
                   c.COLUMN_NAME,
                   c.ORDINAL_POSITION,
                   c.DATA_TYPE,
                   c.CHARACTER_MAXIMUM_LENGTH,
                   n.CONSTRAINT_TYPE,
                   k.REFERENCED_TABLE_SCHEMA,
                   k.REFERENCED_TABLE_NAME,
                   k.REFERENCED_COLUMN_NAME
            FROM INFORMATION_SCHEMA.TABLES t
            LEFT JOIN INFORMATION_SCHEMA.COLUMNS c
                ON t.TABLE_SCHEMA = c.TABLE_SCHEMA AND t.TABLE_NAME = c.TABLE_NAME
            LEFT JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
                ON c.TABLE_SCHEMA = k.TABLE_SCHEMA AND c.TABLE_NAME = k.TABLE_NAME AND c.COLUMN_NAME = k.COLUMN_NAME
            LEFT JOIN INFORMATION_SCHEMA.TABLE_CONSTRAINTS n
                ON k.CONSTRAINT_SCHEMA = n.CONSTRAINT_SCHEMA AND k.CONSTRAINT_NAME = n.CONSTRAINT_NAME AND k.TABLE_SCHEMA = n.TABLE_SCHEMA AND k.TABLE_NAME = n.TABLE_NAME
            WHERE t.TABLE_TYPE = 'BASE TABLE'
              AND t.TABLE_SCHEMA = 'pmb_readymix_standard'
            ORDER BY t.TABLE_NAME, c.ORDINAL_POSITION;
        `;

        const [rows] = await connection.query(lucidQuery);
        
        if (rows.length > 0) {
            const headers = Object.keys(rows[0]);
            console.log(headers.join('\t'));
            rows.forEach(row => {
                console.log(headers.map(h => row[h] === null ? '' : row[h]).join('\t'));
            });
        }

    } catch (err) {
        process.exit(1);
    } finally {
        await connection.end();
    }
}

main();
