const express = require('express');
const router = express.Router();

const {
    addPayment,
    getPaymentsByOrderId,
    getPaymentSummary
} = require('../controllers/paymentController');

const verifyToken = require('../middleware/authMiddleware');

// Add payment
router.post('/', verifyToken, addPayment);

// Get payment summary
router.get('/summary/:orderId', verifyToken, getPaymentSummary);

// Get payments by order ID
router.get('/:orderId', verifyToken, getPaymentsByOrderId);

module.exports = router;