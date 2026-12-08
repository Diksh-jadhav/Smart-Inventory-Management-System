const pool = require('../config/db');
const Joi = require('joi');

// Purchase order validation schema
const purchaseOrderSchema = Joi.object({
    supplier_id: Joi.number().integer().positive().required(),

    items: Joi.array()
        .items(
            Joi.object({
                product_id: Joi.number().integer().positive().required(),
                quantity: Joi.number().integer().min(1).required(),
                unit_cost: Joi.number().min(0).required()
            })
        )
        .min(1)
        .required()
});

// Create purchase order
const createPurchaseOrder = async (req, res) => {
    let client;

    try {
        const { error, value } = purchaseOrderSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');

        let totalAmount = 0;
        const purchaseItems = [];

        // Calculate purchase order total
        for (const item of value.items) {
            const productResult = await client.query(
                `SELECT id, name
                 FROM products
                 WHERE id = $1`,
                [item.product_id]
            );

            if (productResult.rows.length === 0) {
                await client.query('ROLLBACK');

                return res.status(404).json({
                    message: `Product ${item.product_id} not found`
                });
            }

            const subtotal = Number(
                (item.quantity * item.unit_cost).toFixed(2)
            );

            totalAmount += subtotal;

            purchaseItems.push({
                product_id: item.product_id,
                quantity: item.quantity,
                unit_cost: item.unit_cost,
                subtotal
            });
        }

        // Create purchase order
        const orderResult = await client.query(
            `INSERT INTO purchase_orders
                (supplier_id, user_id, total_amount, status)
             VALUES ($1, $2, $3, 'pending')
             RETURNING *`,
            [
                value.supplier_id,
                req.user.id,
                totalAmount
            ]
        );

        const purchaseOrder = orderResult.rows[0];

        // Insert purchase order items
        for (const item of purchaseItems) {
            await client.query(
                `INSERT INTO purchase_order_items
                    (purchase_order_id, product_id, quantity, unit_cost, subtotal)
                 VALUES ($1, $2, $3, $4, $5)`,
                [
                    purchaseOrder.id,
                    item.product_id,
                    item.quantity,
                    item.unit_cost,
                    item.subtotal
                ]
            );
        }

        await client.query('COMMIT');

        return res.status(201).json({
            message: 'Purchase order created successfully',
            purchase_order: purchaseOrder,
            items: purchaseItems
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('Create purchase order error:', error);

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Invalid supplier or user ID'
            });
        }

        return res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
// Get all purchase orders
const getPurchaseOrders = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                po.id,
                po.supplier_id,
                s.name AS supplier_name,
                po.user_id,
                u.name AS created_by,
                po.total_amount,
                po.status,
                po.created_at
             FROM purchase_orders po
             LEFT JOIN suppliers s ON po.supplier_id = s.id
             LEFT JOIN users u ON po.user_id = u.id
             ORDER BY po.created_at DESC`
        );

        return res.status(200).json({
            count: result.rows.length,
            purchase_orders: result.rows
        });

    } catch (error) {
        console.error('Get purchase orders error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};
// Get purchase order by ID
const getPurchaseOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) <= 0) {
            return res.status(400).json({
                message: 'Invalid purchase order ID'
            });
        }

        const orderResult = await pool.query(
            `SELECT
                po.id,
                po.supplier_id,
                s.name AS supplier_name,
                po.user_id,
                u.name AS created_by,
                po.total_amount,
                po.status,
                po.created_at
             FROM purchase_orders po
             LEFT JOIN suppliers s ON po.supplier_id = s.id
             LEFT JOIN users u ON po.user_id = u.id
             WHERE po.id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Purchase order not found'
            });
        }

        const itemsResult = await pool.query(
            `SELECT
                poi.id,
                poi.product_id,
                p.name AS product_name,
                poi.quantity,
                poi.unit_cost,
                poi.subtotal
             FROM purchase_order_items poi
             JOIN products p ON poi.product_id = p.id
             WHERE poi.purchase_order_id = $1
             ORDER BY poi.id`,
            [id]
        );

        return res.status(200).json({
            purchase_order: orderResult.rows[0],
            items: itemsResult.rows
        });

    } catch (error) {
        console.error('Get purchase order by ID error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};
// Receive purchase order
const receivePurchaseOrder = async (req, res) => {
    let client;

    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) <= 0) {
            return res.status(400).json({
                message: 'Invalid purchase order ID'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');

        // Lock purchase order
        const orderResult = await client.query(
            `SELECT *
             FROM purchase_orders
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Purchase order not found'
            });
        }

        const order = orderResult.rows[0];

        if (order.status !== 'pending') {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: `Cannot receive a purchase order with status: ${order.status}`
            });
        }

        // Get purchase order items
        const itemsResult = await client.query(
            `SELECT product_id, quantity
             FROM purchase_order_items
             WHERE purchase_order_id = $1
             ORDER BY product_id
             FOR UPDATE`,
            [id]
        );

        if (itemsResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'Purchase order has no items'
            });
        }

        // Set stock movement details for the existing trigger
        await client.query(
            `SELECT set_config('app.stock_reason', $1, true)`,
            ['Purchase order received']
        );

        await client.query(
            `SELECT set_config('app.user_id', $1, true)`,
            [String(req.user.id)]
        );

        // Increase product stock
        for (const item of itemsResult.rows) {
            const updateResult = await client.query(
                `UPDATE products
                 SET quantity = quantity + $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2
                 RETURNING id, name, quantity`,
                [item.quantity, item.product_id]
            );

            if (updateResult.rows.length === 0) {
                throw new Error(`Product ${item.product_id} not found`);
            }
        }

        // Update purchase order status
        const updatedOrder = await client.query(
            `UPDATE purchase_orders
             SET status = 'received'
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            message: 'Purchase order received successfully. Stock updated.',
            purchase_order: updatedOrder.rows[0],
            received_items: itemsResult.rows
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('Receive purchase order error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
// Cancel purchase order
const cancelPurchaseOrder = async (req, res) => {
    let client;

    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) <= 0) {
            return res.status(400).json({
                message: 'Invalid purchase order ID'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');

        // Lock purchase order
        const orderResult = await client.query(
            `SELECT *
             FROM purchase_orders
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Purchase order not found'
            });
        }

        const order = orderResult.rows[0];

        // Only pending orders can be cancelled
        if (order.status !== 'pending') {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: `Cannot cancel a purchase order with status: ${order.status}`
            });
        }

        // Update purchase order status
        const result = await client.query(
            `UPDATE purchase_orders
             SET status = 'cancelled'
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            message: 'Purchase order cancelled successfully',
            purchase_order: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('Cancel purchase order error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
module.exports = {
    createPurchaseOrder,
    getPurchaseOrders,
    getPurchaseOrderById,
    receivePurchaseOrder,
    cancelPurchaseOrder
};