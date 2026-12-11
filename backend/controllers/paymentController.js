
const pool = require('../config/db');
const Joi = require('joi');

// Payment validation schema
const paymentSchema = Joi.object({
    order_id: Joi.number().integer().positive().required(),
    amount: Joi.number().positive().required(),

    payment_method: Joi.string()
        .valid('cash', 'card', 'upi', 'bank_transfer')
        .required(),

    transaction_reference: Joi.string()
        .max(150)
        .allow('', null)
        .optional()
});

// Add payment
const addPayment = async (req, res) => {
    let client;

    try {
        const { error, value } = paymentSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');

        // Check and lock order
        const orderResult = await client.query(
            `SELECT id, total_amount, status
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [value.order_id]
        );

        if (orderResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Order not found'
            });
        }

        const order = orderResult.rows[0];

        if (order.status === 'cancelled') {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'Cannot add payment to a cancelled order'
            });
        }

        // Calculate remaining balance
        const paymentResult = await client.query(
            `SELECT COALESCE(SUM(amount), 0) AS paid_amount
             FROM payments
             WHERE order_id = $1
             AND payment_status = 'completed'`,
            [value.order_id]
        );

        const totalAmount = Number(order.total_amount);
        const paidAmount = Number(paymentResult.rows[0].paid_amount);
        const remainingAmount = totalAmount - paidAmount;

        if (value.amount > remainingAmount) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'Payment exceeds the remaining order amount',
                remaining_amount: remainingAmount
            });
        }

        // Insert payment
        const result = await client.query(
            `INSERT INTO payments
                (order_id, amount, payment_method, transaction_reference)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                value.order_id,
                value.amount,
                value.payment_method,
                value.transaction_reference || null
            ]
        );

        await client.query('COMMIT');

        return res.status(201).json({
            message: 'Payment recorded successfully',
            payment: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('Add payment error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


const getAllPayments = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 50, 1),
            100
        );

        const offset = (page - 1) * limit;

        // Fetch paginated payments
        const result = await pool.query(
            `SELECT
                p.id,
                p.order_id,
                c.name AS customer,
                p.amount,
                p.payment_method,
                p.payment_status,
                p.transaction_reference,
                p.paid_at,
                o.total_amount
             FROM payments p
             JOIN orders o ON p.order_id = o.id
             LEFT JOIN customers c ON o.customer_id = c.id
             ORDER BY p.paid_at DESC NULLS LAST, p.id DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );

        // Get total payment count
        const countResult = await pool.query(
            'SELECT COUNT(*) FROM payments'
        );

        const totalPayments = Number(countResult.rows[0].count);

        const totalPages = Math.ceil(totalPayments / limit);

        return res.status(200).json({
            message: 'Payments fetched successfully',
            count: result.rows.length,
            totalPayments,
            currentPage: page,
            totalPages,
            payments: result.rows
        });

    } catch (error) {
        console.error('Get all payments error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Get payments by order ID
const getPaymentsByOrderId = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!/^\d+$/.test(orderId) || Number(orderId) <= 0) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        const orderResult = await pool.query(
            `SELECT id FROM orders WHERE id = $1`,
            [orderId]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        const result = await pool.query(
            `SELECT
                id AS payment_id,
                order_id,
                amount,
                payment_method,
                payment_status,
                transaction_reference,
                paid_at
             FROM payments
             WHERE order_id = $1
             ORDER BY paid_at DESC`,
            [orderId]
        );

        return res.status(200).json({
            message: 'Payments fetched successfully',
            order_id: orderId,
            count: result.rows.length,
            payments: result.rows
        });

    } catch (error) {
        console.error('Get payments error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Get payment summary by order ID
const getPaymentSummary = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!/^\d+$/.test(orderId) || Number(orderId) <= 0) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        const result = await pool.query(
            `SELECT
                o.id AS order_id,
                o.total_amount,
                o.status AS order_status,
                COALESCE(
                    SUM(
                        CASE
                            WHEN p.payment_status = 'completed'
                            THEN p.amount
                            ELSE 0
                        END
                    ), 0
                ) AS paid_amount
             FROM orders o
             LEFT JOIN payments p ON o.id = p.order_id
             WHERE o.id = $1
             GROUP BY o.id`,
            [orderId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        const summary = result.rows[0];

        const totalAmount = Number(summary.total_amount);
        const paidAmount = Number(summary.paid_amount);
        const remainingAmount = totalAmount - paidAmount;

        const paymentPercentage = totalAmount > 0
            ? Number(((paidAmount / totalAmount) * 100).toFixed(2))
            : 0;

        return res.status(200).json({
            message: 'Payment summary fetched successfully',
            summary: {
                order_id: summary.order_id,
                order_status: summary.order_status,
                total_amount: totalAmount,
                paid_amount: paidAmount,
                remaining_amount: remainingAmount,
                payment_percentage: paymentPercentage
            }
        });

    } catch (error) {
        console.error('Payment summary error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = {
    addPayment,
    getAllPayments,
    getPaymentsByOrderId,
    getPaymentSummary
};
