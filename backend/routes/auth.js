const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const loginLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 menit
    max: 10, // batasi setiap IP hingga 10 request per windowMs
    message: { message: 'Terlalu banyak percobaan login, coba lagi setelah 5 menit' },
    standardHeaders: true,
    legacyHeaders: false,
});

router.post('/login', loginLimiter, authController.login);
router.post('/customer-login', loginLimiter, authController.customerLogin);
router.get('/me', authenticateToken, authController.getMe);
router.get('/customers', authenticateToken, authController.getCustomers);

module.exports = router;
