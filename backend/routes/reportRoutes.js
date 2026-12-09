
const express = require('express');
const router = express.Router();

const {
    getDailySalesReport,
    getProductProfitReport,
    getLowStockReport
} = require('../controllers/reportController');

const verifyToken = require('../middleware/authMiddleware');

// Daily sales report
router.get(
    '/daily-sales',
    verifyToken,
    getDailySalesReport
);

// Product profit report
router.get(
    '/product-profit',
    verifyToken,
    getProductProfitReport
);
// Low stock report
router.get(
    '/low-stock',
    verifyToken,
    getLowStockReport
);

module.exports = router;
