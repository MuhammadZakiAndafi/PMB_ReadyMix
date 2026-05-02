const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
    const con = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
    const migrationDir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(migrationDir).filter(f => f.endsWith('.sql')).sort();
    
    for (const file of files) {
        try {
            const sql = fs.readFileSync(path.join(migrationDir, file), 'utf8');
            const statements = sql.split(';').map(s => s.trim()).filter(s => s && !s.startsWith('--'));
            for (const stmt of statements) {
                if (stmt) await con.query(stmt);
            }
            console.log('✅', file);
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME' || e.message.includes('Duplicate column') || e.message.includes('already exists')) {
                console.log('⏭️  Skipped (already applied):', file);
            } else {
                console.error('❌', file, ':', e.message);
            }
        }
    }
    
    process.exit(0);
}

runMigrations();
