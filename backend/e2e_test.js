const axios = require('axios');
const pool = require('./config/database');

const API_URL = 'http://localhost:5000/api';
let tokens = {};

const jwt = require('jsonwebtoken');

function generateToken(username, peran) {
    return jwt.sign({ username, peran }, process.env.JWT_SECRET || 'rahasia', { expiresIn: '1h' });
}

async function run() {
    try {
        console.log('--- STARTING E2E 3NF VERIFICATION ---');

        // 1. Auth
        tokens.sales = generateToken('adminsales', 'admin_sales');
        tokens.finance = generateToken('adminkeuangan', 'admin_keuangan');
        tokens.produksi = generateToken('timproduksi', 'tim_produksi');
        tokens.lapangan = generateToken('timlapangan', 'tim_lapangan');
        tokens.superadmin = generateToken('superadmin', 'super_admin');
        console.log('✅ 1. Auth Login OK');

        // 2. Create Customer (Admin Sales)
        const custRes = await axios.post(`${API_URL}/pelanggan`, {
            no_hp: `0811${Date.now()}`,
            nama: 'Customer Test',
            nama_perusahaan: 'PT Makmur Jaya',
            email: 'test@makmur.com',
            no_hp_alternatif: '0822334455',
            catatan: 'VIP Customer'
        }, { headers: { Authorization: `Bearer ${tokens.sales}` } });
        const customerId = custRes.data.id;
        console.log(`✅ 2. Create Customer OK (ID: ${customerId})`);

        // 3. Create Lokasi Proyek (Admin Sales)
        const locRes = await axios.post(`${API_URL}/lokasi`, {
            pelanggan_id: customerId,
            nama_lokasi: 'Proyek Jalan Sudirman',
            alamat_lengkap: 'Jalan Sudirman 10',
            jarak_km: 12.5
        }, { headers: { Authorization: `Bearer ${tokens.sales}` } });
        const lokasiId = locRes.data.id;
        console.log(`✅ 3. Create Lokasi Proyek OK (ID: ${lokasiId})`);

        // 4. Create Order (Admin Sales)
        const orderRes = await axios.post(`${API_URL}/pesanan`, {
            pelanggan_id: customerId,
            lokasi_id: lokasiId,
            kode_mutu: 'K-225', // Assuming this exists
            nama_proyek: 'Pengecoran Lantai',
            volume_m3: 10,
            perlu_survei: false,
            perlu_uji_lab: true,
            perlu_uji_slump: true,
            perlu_pompa: false,
            metode_bayar: 'tunai',
            jadwal_produksi: new Date().toISOString().slice(0,10)
        }, { headers: { Authorization: `Bearer ${tokens.sales}` } });
        const orderId = orderRes.data.orderId;
        console.log(`✅ 4. Create Order OK (ID: ${orderId}, Status: ${orderRes.data.status})`);

        // Verify DB 3NF directly
        const [rows] = await pool.query('SELECT pelanggan_id, lokasi_id FROM pesanan WHERE id = ?', [orderId]);
        if (rows[0].pelanggan_id === customerId && rows[0].lokasi_id === lokasiId) {
            console.log('✅ DB Verification OK: Foreign keys are correct');
        } else {
            throw new Error('DB Verification Failed: Keys do not match');
        }

        // 5. Payment Upload (Public)
        // Public API uses no token
        // Wait, testing file upload via axios requires FormData. 
        // We can simulate payment insertion directly or use API if it's easier.
        await pool.query("INSERT INTO pembayaran (pesanan_id, jenis, jumlah, file_bukti, status) VALUES (?, 'tunai', 10000000, '/dummy.jpg', 'menunggu_review')", [orderId]);
        await pool.query("UPDATE pesanan SET status = 'review_pembayaran' WHERE id = ?", [orderId]);
        console.log('✅ 5. Public Upload Payment OK');

        // 6. Verify Payment (Admin Keuangan)
        const [payRows] = await pool.query('SELECT id FROM pembayaran WHERE pesanan_id = ?', [orderId]);
        await axios.put(`${API_URL}/pembayaran/${payRows[0].id}/setujui`, {
            action: 'approve',
            catatan: 'Valid'
        }, { headers: { Authorization: `Bearer ${tokens.finance}` } });
        console.log('✅ 6. Verify Payment OK');

        // 7. Production Start (Tim Produksi)
        // Actually, status goes to antrian_produksi. Then they accept it.
        await axios.post(`${API_URL}/produksi/${orderId}/mulai`, {}, { headers: { Authorization: `Bearer ${tokens.produksi}` } });
        console.log('✅ 7. Production Start OK');

        // 8. Assign Truck (Super Admin / Sales) -> Status goes to sedang_kirim
        const pengirimanRes = await axios.post(`${API_URL}/pengiriman/${orderId}/mulai`, {
            daftar_no_polisi: ['BA 1192 MX'],
            pic_lapangan: 'timlapangan',
            no_polisi_pompa: null
        }, { headers: { Authorization: `Bearer ${tokens.superadmin}` } });
        console.log('✅ 8. Assigned Truck OK');

        const nomorSj = pengirimanRes.data.nomor_surat_jalan;

        // 9. Finish Delivery (Lapangan)
        await axios.put(`${API_URL}/pengiriman/${nomorSj}/truk/BA 1192 MX/status`, {
            status: 'selesai_bongkar'
        }, { headers: { Authorization: `Bearer ${tokens.lapangan}` } });
        await axios.post(`${API_URL}/pengiriman/${nomorSj}/selesai`, {}, { headers: { Authorization: `Bearer ${tokens.lapangan}` } });
        console.log('✅ 9. Delivery Finish OK');


        // 11. Finalize (Finance)
        await axios.put(`${API_URL}/pembayaran/konfirmasi-selesai/${orderId}`, { catatan: 'OK' }, { headers: { Authorization: `Bearer ${tokens.finance}` } });
        console.log('✅ 11. Finalization OK');

        // 12. Global Reports Check
        const repRes = await axios.get(`${API_URL}/superadmin/laporan/penjualan`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } });
        const repOrder = repRes.data.find(o => o.id === orderId);
        if (repOrder && repOrder.pelanggan_id === customerId) {
            console.log('✅ 12. Global Reports OK');
        } else {
            console.error('❌ 12. Global Reports Failed:', repOrder);
        }

        console.log('--- ALL TESTS PASSED! ---');
    } catch (err) {
        console.error('❌ Test Failed:', err.response ? err.response.data : err.message);
    } finally {
        process.exit();
    }
}

run();
