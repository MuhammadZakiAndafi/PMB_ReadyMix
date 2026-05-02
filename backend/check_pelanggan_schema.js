const pool = require('./config/database');
async function check() {
    const [rows] = await pool.query('DESCRIBE pelanggan');
    console.table(rows);
    await pool.end();
}
check();
