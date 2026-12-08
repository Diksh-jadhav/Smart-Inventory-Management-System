
const express = require('express');
const router = express.Router();

const {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
} = require('../controllers/productController');

const verifyToken = require('../middleware/authMiddleware');

// Get all products
router.get('/', verifyToken, getProducts);

// Create product
router.post('/', verifyToken, createProduct);

// Update product
router.put('/:id', verifyToken, updateProduct);

// Delete product
router.delete('/:id', verifyToken, deleteProduct);

module.exports = router;
