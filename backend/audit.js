const mysql = require('mysql2/promise');
async function run() {
    const con = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
    const [tables] = await con.query('SHOW TABLES');
    console.log('TABLES:', tables.map(t => Object.values(t)[0]).join(', '));
    const [mutasi] = await con.query('DESCRIBE mutasi_stok');
    console.log('MUTASI_STOK:', mutasi.map(c => c.Field + '(' + c.Type + ')').join(', '));
    const [kendaraan] = await con.query('DESCRIBE kendaraan');
    console.log('KENDARAAN:', kendaraan.map(c => c.Field + '(' + c.Type + ')').join(', '));
    const [pengiriman] = await con.query('DESCRIBE pengiriman');
    console.log('PENGIRIMAN:', pengiriman.map(c => c.Field + '(' + c.Type + ')').join(', '));
    const [pesanan] = await con.query('DESCRIBE pesanan');
    console.log('PESANAN:', pesanan.map(c => c.Field + '(' + c.Type + ')').join(', '));
    const [mutasiSample] = await con.query('SELECT * FROM mutasi_stok LIMIT 5');
    console.log('MUTASI_STOK sample:', JSON.stringify(mutasiSample));
    process.exit(0);
}
run();
