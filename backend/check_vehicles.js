const pool = require('./config/database');
async function check() {
  const [rows] = await pool.query('SELECT * FROM kendaraan');
  console.log(JSON.stringify(rows, null, 2));
  process.exit();
}
check();
