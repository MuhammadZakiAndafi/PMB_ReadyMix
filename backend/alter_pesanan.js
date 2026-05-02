const pool = require('./config/database');
async function run() {
    try {
        await pool.query('ALTER TABLE pesanan ADD COLUMN tanggal_produksi DATE AFTER tenggat_pelunasan');
        await pool.query('ALTER TABLE pesanan ADD COLUMN waktu_produksi TIME AFTER tanggal_produksi');
        console.log('Altered pesanan successfully');
    } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') console.log('Already altered');
        else console.error(e);
    }
    process.exit(0);
}
run();
