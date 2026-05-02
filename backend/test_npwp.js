require('dotenv').config();
const pool = require('./config/database');

async function test() {
    const npwpDigits = '123456789012000';
    console.log('Testing with digits:', npwpDigits);

    // Test query baru dengan REPLACE
    const [rows] = await pool.query(
        `SELECT id, nama, nama_perusahaan, npwp,
         REPLACE(REPLACE(REPLACE(COALESCE(npwp,''), '.', ''), '-', ''), ' ', '') AS npwp_clean
         FROM pelanggan 
         WHERE REPLACE(REPLACE(REPLACE(COALESCE(npwp,''), '.', ''), '-', ''), ' ', '') = ?
         LIMIT 1`,
        [npwpDigits]
    );

    console.log('Result rows:', rows.length);
    if (rows.length > 0) {
        console.log('✅ Found:', rows[0].nama, '|', rows[0].npwp, '| clean:', rows[0].npwp_clean);
    } else {
        console.log('❌ Not found. Showing all NPWP in DB:');
        const [all] = await pool.query('SELECT id, nama, npwp FROM pelanggan WHERE npwp IS NOT NULL');
        all.forEach(r => console.log(`  id=${r.id}: [${r.npwp}] → clean=[${(r.npwp||'').replace(/[.\-\s]/g,'')}]`));
    }

    await pool.end();
}

test().catch(e => { console.error('Error:', e.message); process.exit(1); });
