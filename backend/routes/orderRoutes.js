const express = require('express');
const router = express.Router();

const {
    createOrder,
    getOrders,
    getOrderById,
    cancelOrder
} = require('../controllers/orderController');
const verifyToken = require('../middleware/authMiddleware');

// Get all orders
router.get('/', verifyToken, getOrders);

// Get order by ID
router.get('/:id', verifyToken, getOrderById);

// Create a new order
router.post('/', verifyToken, createOrder);
// Cancel an order
router.patch('/:id/cancel', verifyToken, cancelOrder);

module.exports = router;