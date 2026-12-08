const express = require('express');
const router = express.Router();

const {
    getCustomers,
    createCustomer,
    updateCustomer,
    deleteCustomer
} = require('../controllers/customerController');

const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, getCustomers);
router.post('/', verifyToken, createCustomer);
router.put('/:id', verifyToken, updateCustomer);
router.delete('/:id', verifyToken, deleteCustomer);

module.exports = router;