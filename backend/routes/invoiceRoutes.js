
const express = require('express');
const router = express.Router();

const {
    generateInvoice
} = require('../controllers/invoiceController');

const verifyToken = require('../middleware/authMiddleware');

// Generate and download order invoice
router.get(
    '/:id',
    verifyToken,
    generateInvoice
);

module.exports = router;
