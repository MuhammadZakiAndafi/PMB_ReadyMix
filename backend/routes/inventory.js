// backend/routes/inventory.js
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Get all inventory
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT nama AS item_name, satuan, stok_saat_ini AS quantity, stok_minimum AS min_stock_level FROM bahan_baku ORDER BY nama ASC');
        const standardized = rows.map(item => ({
            ...item,
            quantity: Number(item.quantity) || 0,
            min_stock_level: Number(item.min_stock_level) || 0
        }));
        res.json(standardized);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
