
const pool = require('../config/db');
const Joi = require('joi');

// Order validation schema
const orderSchema = Joi.object({
    customer_id: Joi.number().integer().positive().allow(null).optional(),

    items: Joi.array()
        .items(
            Joi.object({
                product_id: Joi.number().integer().positive().required(),
                quantity: Joi.number().integer().min(1).required()
            })
        )
        .min(1)
        .required()
});

const createOrder = async (req, res) => {
    const client = await pool.connect();

    try {
        // 1. Validate request data
        const { error, value } = orderSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { customer_id, items } = value;

        // 2. Start database transaction
        await client.query('BEGIN');

        let totalAmount = 0;
        const orderItems = [];

        // 3. Set stock movement details for trigger
        await client.query(
            `SELECT set_config('app.stock_reason', $1, true),
                    set_config('app.user_id', $2, true)`,
            ['Order placed', String(req.user.id)]
        );

        // 4. Process each product
        for (const item of items) {

            // Lock product row to prevent simultaneous stock updates
            const productResult = await client.query(
                `SELECT id, name, cost_price, selling_price, quantity
                 FROM products
                 WHERE id = $1
                 FOR UPDATE`,
                [item.product_id]
            );

            if (productResult.rows.length === 0) {
                throw new Error(`Product ${item.product_id} not found`);
            }

            const product = productResult.rows[0];

            // 5. Check available stock
            if (product.quantity < item.quantity) {
                throw new Error(
                    `Insufficient stock for ${product.name}. Available: ${product.quantity}`
                );
            }

            // 6. Calculate subtotal using database prices
            const subtotal =
                Number(product.selling_price) * item.quantity;

            totalAmount += subtotal;

            orderItems.push({
                product_id: product.id,
                quantity: item.quantity,
                cost_price: product.cost_price,
                unit_price: product.selling_price,
                subtotal
            });

            // 7. Reduce product stock
            await client.query(
                `UPDATE products
                 SET quantity = quantity - $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [item.quantity, item.product_id]
            );
        }

        // 8. Create order
        const orderResult = await client.query(
            `INSERT INTO orders
             (customer_id, user_id, total_amount, status)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                customer_id ?? null,
                req.user.id,
                totalAmount,
                'completed'
            ]
        );

        const order = orderResult.rows[0];

        // 9. Insert order items
        for (const item of orderItems) {
            await client.query(
                `INSERT INTO order_items
                 (order_id, product_id, quantity,
                  cost_price, unit_price, subtotal)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    order.id,
                    item.product_id,
                    item.quantity,
                    item.cost_price,
                    item.unit_price,
                    item.subtotal
                ]
            );
        }

        // 10. Commit transaction
        await client.query('COMMIT');

        res.status(201).json({
            message: 'Order created successfully',
            order,
            items: orderItems
        });

    } catch (error) {

        // Roll back all database changes if anything fails
        await client.query('ROLLBACK');

        console.error('Create order error:', error.message);

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Invalid customer or user reference'
            });
        }

        if (
            error.message.includes('Insufficient stock') ||
            error.message.includes('not found')
        ) {
            return res.status(400).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: 'Failed to create order'
        });

    } finally {
        client.release();
    }
};

// Get orders with pagination
const getOrders = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 50, 1),
            100
        );

        const offset = (page - 1) * limit;

        // Fetch only the required page of orders
        const result = await pool.query(`
            SELECT
                o.id AS order_id,
                o.customer_id,
                c.name AS customer_name,
                o.user_id,
                u.name AS staff_name,
                o.total_amount,
                o.status,
                o.created_at
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            LEFT JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC, o.id DESC
            LIMIT $1 OFFSET $2
        `, [limit, offset]);

        // Get total order count
        const countResult = await pool.query(
            'SELECT COUNT(*) FROM orders'
        );

        const totalOrders = Number(countResult.rows[0].count);

        return res.status(200).json({
            message: 'Orders fetched successfully',
            count: result.rows.length,
            totalOrders,
            currentPage: page,
            totalPages: Math.ceil(totalOrders / limit),
            orders: result.rows
        });

    } catch (error) {
        console.error('Get orders error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Get order by ID
const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate order ID
        if (!/^\d+$/.test(id) || Number(id) <= 0) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        // Fetch order details
        const orderResult = await pool.query(`
            SELECT
                o.id AS order_id,
                o.customer_id,
                c.name AS customer_name,
                c.phone AS customer_phone,
                o.user_id,
                u.name AS staff_name,
                o.total_amount,
                o.status,
                o.created_at
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            LEFT JOIN users u ON o.user_id = u.id
            WHERE o.id = $1
        `, [id]);

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        // Fetch products in this order
        const itemsResult = await pool.query(`
            SELECT
                oi.id AS order_item_id,
                oi.product_id,
                p.name AS product_name,
                oi.quantity,
                oi.cost_price,
                oi.unit_price,
                oi.subtotal
            FROM order_items oi
            LEFT JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = $1
            ORDER BY oi.id
        `, [id]);

        return res.status(200).json({
            message: 'Order fetched successfully',
            order: {
                ...orderResult.rows[0],
                items: itemsResult.rows
            }
        });

    } catch (error) {
        console.error('Get order by ID error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};
// Cancel an order and restore product stock
const cancelOrder = async (req, res) => {
    const client = await pool.connect();

    try {
        const { id } = req.params;

        // Validate order ID
        if (!/^\d+$/.test(id) || Number(id) <= 0) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        await client.query('BEGIN');

        // Lock the order
        const orderResult = await client.query(
            `SELECT id, status
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [id]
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

            return res.status(409).json({
                message: 'Order is already cancelled'
            });
        }

        // Get all products belonging to this order
        const itemsResult = await client.query(
            `SELECT product_id, quantity
             FROM order_items
             WHERE order_id = $1
             ORDER BY product_id`,
            [id]
        );

        // Configure stock movement logging
        await client.query(
            `SELECT set_config('app.stock_reason', 'Order cancelled - stock restored', true)`
        );

        await client.query(
            `SELECT set_config('app.user_id', $1, true)`,
            [String(req.user.id)]
        );

        // Restore product stock
        for (const item of itemsResult.rows) {
            await client.query(
                `UPDATE products
                 SET quantity = quantity + $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [item.quantity, item.product_id]
            );
        }

        // Update order status
        await client.query(
            `UPDATE orders
             SET status = 'cancelled'
             WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            message: 'Order cancelled successfully. Product stock restored.',
            order_id: id,
            status: 'cancelled'
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Cancel order error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        client.release();
    }
};
module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    cancelOrder
};