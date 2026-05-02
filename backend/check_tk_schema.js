const pool = require('./config/database');
async function check() {
    const [rows] = await pool.query('DESCRIBE tagihan_kolektif');
    console.table(rows);
    await pool.end();
}
check();
