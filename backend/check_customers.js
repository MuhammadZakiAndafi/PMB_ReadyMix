const pool = require('./config/database');
(async () => {
    const [rows] = await pool.query(
        `SELECT pl.id, pl.nama, pl.no_hp, pl.tipe, COUNT(p.id) as jumlah_pesanan
         FROM pelanggan pl
         LEFT JOIN pesanan p ON p.pelanggan_id = pl.id
         WHERE pl.tipe = 'perorangan'
         GROUP BY pl.id
         HAVING jumlah_pesanan > 0`
    );
    console.log('Pelanggan perorangan dengan pesanan:');
    console.log(JSON.stringify(rows, null, 2));
    process.exit();
})();
