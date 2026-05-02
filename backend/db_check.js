const pool = require('./config/database');
async function run() {
    const q = process.argv[2];
    try {
        const [rows] = await pool.query(q);
        console.log(JSON.stringify(rows, null, 2));
    } catch (e) {
        console.error(e);
    } finally {
        process.exit();
    }
}
run();
