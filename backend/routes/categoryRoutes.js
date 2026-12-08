
const express = require('express');
const router = express.Router();
const {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
} = require('../controllers/categoryController');

const verifyToken = require('../middleware/authMiddleware');

// Create category
router.post('/', verifyToken, createCategory);

// Get all categories
router.get('/', verifyToken, getCategories);

// Update category
router.put('/:id', verifyToken, updateCategory);

// Delete category
router.delete('/:id', verifyToken, deleteCategory);

module.exports = router;
