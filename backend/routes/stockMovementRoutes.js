
const express = require('express');
const router = express.Router();

const { getStockMovements } = require('../controllers/stockMovementController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, getStockMovements);

module.exports = router;
