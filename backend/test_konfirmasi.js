const mysql = require('mysql2/promise');
const api = require('axios');

async function test() {
    try {
        const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'pmb_readymix' });
        const [rows] = await conn.query("SELECT username FROM pengguna WHERE peran='admin_keuangan' LIMIT 1");
        const username = rows[0].username;
        await conn.end();

        console.log("Found admin_keuangan:", username);

        const resLogin = await api.post('http://localhost:5000/api/auth/login', {
            username: username,
            password: 'password'
        });
        const token = resLogin.data.token;
        console.log("Logged in:", token.substring(0, 20) + "...");

        try {
            const res = await api.put('http://localhost:5000/api/pembayaran/konfirmasi-selesai/ORD-20260426-0001', {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log("Success:", res.data);
        } catch (e) {
            console.error("PUT Error Response:", e.response ? e.response.data : e.message);
        }
    } catch (e) {
        console.error("Outer Error:", e.response ? e.response.data : e.message);
    }
}
test();
