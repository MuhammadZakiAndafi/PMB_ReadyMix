require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const fs      = require('fs');

const origError = console.error;
console.error = function() {
    origError.apply(console, arguments);
    const text = Array.from(arguments).map(a => typeof a === 'object' ? JSON.stringify(a, Object.getOwnPropertyNames(a)) : a).join(' ');
    fs.appendFileSync(path.join(__dirname, 'error_log.txt'), new Date().toISOString() + ' ' + text + '\n');
};

// ── CORS — whitelist origin yang diizinkan ────────────────────────────────────
const ALLOWED_ORIGINS = [
    'http://localhost:5173',   // Vite dev server
    'http://localhost:3000',   // Alternatif dev
    'http://127.0.0.1:5173',
    process.env.FRONTEND_URL,  // URL production (set di .env)
].filter(Boolean); // hapus undefined jika FRONTEND_URL belum diset

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: (origin, callback) => {
        // Izinkan request tanpa origin (Postman, curl, mobile apps)
        if (!origin) return callback(null, true);
        if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
        callback(new Error(`CORS: Origin '${origin}' tidak diizinkan`));
    },
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',            require('./routes/auth'));
app.use('/api/pesanan',         require('./routes/orders'));
app.use('/api/produksi',        require('./routes/productions'));
app.use('/api/pengiriman',      require('./routes/deliveries'));
app.use('/api/pengajuan-stok',  require('./routes/purchase-request'));
app.use('/api/pembayaran',      require('./routes/payments'));
app.use('/api/kendaraan',       require('./routes/vehicles'));
app.use('/api/lokasi',          require('./routes/lokasi'));
app.use('/api/pelanggan',       require('./routes/pelanggan'));
app.use('/api/bahan-baku',      require('./routes/inventory'));
app.use('/api/superadmin',      require('./routes/superadmin'));
app.use('/api/tagihan-kolektif', require('./routes/collective_billing'));
app.use('/api/portal',          require('./routes/portal'));

// Alias lama → agar tidak langsung 404 saat frontend belum semua diupdate
app.use('/api/orders',           require('./routes/orders'));
app.use('/api/productions',      require('./routes/productions'));
app.use('/api/deliveries',       require('./routes/deliveries'));
app.use('/api/purchase-requests',require('./routes/purchase-request'));
app.use('/api/payments',         require('./routes/payments'));
app.use('/api/vehicles',         require('./routes/vehicles'));
app.use('/api/inventory',        require('./routes/inventory'));
app.use('/api/dashboard',        require('./routes/dashboard'));
app.use('/api/laporan-stok',     require('./routes/laporan-stok'));

app.listen(PORT, () => {
    console.log(`PMB Ready-Mix API berjalan di port ${PORT}`);
});
