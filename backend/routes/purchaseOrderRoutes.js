const express = require('express');
const router = express.Router();

const {
    createPurchaseOrder,
    getPurchaseOrders,
    getPurchaseOrderById,
    receivePurchaseOrder,
    cancelPurchaseOrder
} = require('../controllers/purchaseOrderController');

const verifyToken = require('../middleware/authMiddleware');

// Get all purchase orders
router.get('/', verifyToken, getPurchaseOrders);

// Get purchase order by ID
router.get('/:id', verifyToken, getPurchaseOrderById);

// Create purchase order
router.post('/', verifyToken, createPurchaseOrder);

// Receive purchase order
router.patch('/:id/receive', verifyToken, receivePurchaseOrder);

// Cancel purchase order
router.patch('/:id/cancel', verifyToken, cancelPurchaseOrder);

module.exports = router;