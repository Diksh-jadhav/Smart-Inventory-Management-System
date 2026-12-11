
const express = require('express');
const router = express.Router();

const {
    addPayment,
    getAllPayments,
    getPaymentsByOrderId,
    getPaymentSummary
} = require('../controllers/paymentController');

const verifyToken = require('../middleware/authMiddleware');

// Add payment
router.post('/', verifyToken, addPayment);

// Get all payments
router.get('/', verifyToken, getAllPayments);

// Get payment summary
router.get('/summary/:orderId', verifyToken, getPaymentSummary);

// Get payments by order ID
router.get('/:orderId', verifyToken, getPaymentsByOrderId);

module.exports = router;
