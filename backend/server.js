require('dotenv').config();
const purchaseOrderRoutes = require('./routes/purchaseOrderRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const customerRoutes = require('./routes/customerRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const verifyToken = require('./middleware/authMiddleware');
const authRoutes = require('./routes/authRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const productRoutes = require('./routes/productRoutes');
const authorizeRole = require('./middleware/roleMiddleware');
const reportRoutes = require('./routes/reportRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');

const express = require('express');
const pool = require('./config/db');

const app = express();

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/invoices', invoiceRoutes);

app.get('/', (req, res) => {
    res.send('Smart Inventory Backend is running!');
});

app.get('/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');

        res.json({
            message: 'PostgreSQL connected successfully!',
            time: result.rows[0].now
        });
    } catch (error) {
        console.error('Database connection failed:', error.message);
        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});
app.get('/api/auth/profile', verifyToken, (req, res) => {
    res.status(200).json({
        message: 'Access granted',
        user: req.user
    });
});
// Staff and Admin can access
app.get(
    '/api/auth/staff-dashboard',
    verifyToken,
    authorizeRole('staff', 'admin'),
    (req, res) => {
        res.json({
            message: 'Welcome to Staff Dashboard',
            role: req.user.role
        });
    }
);

// Only Admin can access
app.get(
    '/api/auth/admin-dashboard',
    verifyToken,
    authorizeRole('admin'),
    (req, res) => {
        res.json({
            message: 'Welcome to Admin Dashboard',
            role: req.user.role
        });
    }
);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

