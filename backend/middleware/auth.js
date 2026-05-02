const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Akses ditolak. Token tidak ditemukan.' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        // Kompatibilitas: pastikan req.user.username & req.user.peran selalu tersedia
        req.user.username = decoded.username;
        req.user.peran    = decoded.peran;
        // Alias lama (role) agar komponen frontend lama tidak error
        req.user.role     = decoded.peran;
        next();
    } catch (err) {
        return res.status(403).json({ message: 'Token tidak valid atau sudah kedaluwarsa.' });
    }
}

function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.peran)) {
            return res.status(403).json({ message: 'Akses dilarang. Peran Anda tidak memiliki izin ini.' });
        }
        next();
    };
}

module.exports = { authenticateToken, authorizeRoles };
