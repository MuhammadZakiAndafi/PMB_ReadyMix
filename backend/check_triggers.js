const mysql = require('mysql2/promise');
async function run() {
    try {
        const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
        const [rows] = await conn.query("SHOW TRIGGERS");
        console.log(JSON.stringify(rows, null, 2));
        await conn.end();
    } catch (e) {
        console.error(e);
    }
}
run();
