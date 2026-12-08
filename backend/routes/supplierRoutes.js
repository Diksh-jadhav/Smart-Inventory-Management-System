
const express = require('express');
const router = express.Router();

const {
    getSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier
} = require('../controllers/supplierController');

const verifyToken = require('../middleware/authMiddleware');

// Create supplier
router.post('/', verifyToken, createSupplier);

// Get all suppliers
router.get('/', verifyToken, getSuppliers);

// Update supplier
router.put('/:id', verifyToken, updateSupplier);

// Delete supplier
router.delete('/:id', verifyToken, deleteSupplier);

module.exports = router;
