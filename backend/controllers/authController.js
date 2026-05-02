const pool  = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

// Login
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        const [rows] = await pool.query('SELECT * FROM pengguna WHERE username = ?', [username]);
        if (rows.length === 0)
            return res.status(401).json({ message: 'Username atau password salah' });

        const pengguna = rows[0];
        if (!pengguna.aktif)
            return res.status(403).json({ message: 'Akun tidak aktif. Hubungi Super Admin.' });

        const match = await bcrypt.compare(password, pengguna.password_hash);
        if (!match)
            return res.status(401).json({ message: 'Username atau password salah' });

        // Update login_terakhir
        await pool.query('UPDATE pengguna SET login_terakhir = CURRENT_TIMESTAMP WHERE username = ?', [username]);

        // Log aktivitas
        await pool.query(
            'INSERT INTO log_aktivitas (pengguna, aksi, detail, ip_address) VALUES (?, ?, ?, ?)',
            [username, 'Login', 'Login berhasil', req.ip || null]
        );

        const token = jwt.sign(
            { username: pengguna.username, peran: pengguna.peran, nama: pengguna.nama_lengkap },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login berhasil',
            token,
            user: {
                username:    pengguna.username,
                nama:        pengguna.nama_lengkap,
                peran:       pengguna.peran,
                no_hp:       pengguna.no_hp,
                // Alias lama agar frontend tidak langsung error
                role:        pengguna.peran,
                name:        pengguna.nama_lengkap,
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Customer Login
exports.customerLogin = async (req, res) => {
    try {
        const { identifier } = req.body; // NPWP atau No HP

        const [rows] = await pool.query(
            'SELECT id, nama, nama_perusahaan, tipe, no_hp, npwp FROM pelanggan WHERE no_hp = ? OR npwp = ? LIMIT 1', 
            [identifier, identifier]
        );

        if (rows.length === 0)
            return res.status(401).json({ message: 'Data pelanggan tidak ditemukan. Pastikan No HP atau NPWP sudah benar.' });

        const pelanggan = rows[0];

        const token = jwt.sign(
            { id: pelanggan.id, peran: 'customer', nama: pelanggan.nama },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login berhasil',
            token,
            user: {
                id:             pelanggan.id,
                nama:           pelanggan.nama,
                perusahaan:     pelanggan.nama_perusahaan,
                tipe:           pelanggan.tipe,
                peran:          'customer',
                role:           'customer'
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET profil sendiri
exports.getMe = async (req, res) => {
    try {
        if (req.user.peran === 'customer') {
            const [rows] = await pool.query(
                'SELECT id, nama, nama_perusahaan, tipe, no_hp, npwp FROM pelanggan WHERE id = ?',
                [req.user.id]
            );
            if (rows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
            const p = rows[0];
            return res.json({ id: p.id, nama: p.nama, perusahaan: p.nama_perusahaan, peran: 'customer', role: 'customer' });
        }

        const [rows] = await pool.query(
            'SELECT username, nama_lengkap, peran, no_hp, aktif FROM pengguna WHERE username = ?',
            [req.user.username]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
        const p = rows[0];
        res.json({ ...p, role: p.peran, name: p.nama_lengkap }); // alias untuk kompatibilitas frontend
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET daftar pelanggan (dipindah ke route pelanggan, ini alias untuk kompatibilitas)
exports.getCustomers = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT no_hp, nama, nama_perusahaan FROM pelanggan ORDER BY nama ASC');
        // Alias lama agar frontend tidak perlu diubah sekaligus
        const mapped = rows.map(r => ({ id: r.no_hp, name: r.nama, phone: r.no_hp, ...r }));
        res.json(mapped);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
