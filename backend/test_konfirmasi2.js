const jwt = require('jsonwebtoken');
const api = require('axios');
require('dotenv').config({ path: './.env' });

async function test() {
    try {
        const token = jwt.sign(
            { username: 'adminkeuangan', peran: 'admin_keuangan', nama: 'Admin Keuangan Test' },
            process.env.JWT_SECRET || 'secret123',
            { expiresIn: '24h' }
        );

        console.log("Token:", token.substring(0, 20) + "...");

        const res = await api.put('http://localhost:5000/api/pembayaran/konfirmasi-selesai/ORD-20260426-0001', {}, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log("Success:", res.data);
    } catch (e) {
        console.error("Error:", e.response ? e.response.data : e.message);
    }
}
test();
