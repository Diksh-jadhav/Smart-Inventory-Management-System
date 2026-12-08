
const pool = require('../config/db');
const Joi = require('joi');

// Product validation schema
const productSchema = Joi.object({
    name: Joi.string().trim().min(2).max(150).required(),
    sku: Joi.string().trim().max(50).required(),
    category_id: Joi.number().integer().positive().allow(null).optional(),
    supplier_id: Joi.number().integer().positive().allow(null).optional(),
    cost_price: Joi.number().min(0).required(),
    selling_price: Joi.number().min(0).required(),
    quantity: Joi.number().integer().min(0).default(0),
    reorder_level: Joi.number().integer().min(0).default(10)
});

// Get all products
const getProducts = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM products ORDER BY id ASC'
        );

        res.status(200).json({
            message: 'Products fetched successfully',
            products: result.rows
        });

    } catch (error) {
        console.error('Get products error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Create product
const createProduct = async (req, res) => {
    try {
        const { error, value } = productSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const {
            name,
            sku,
            category_id,
            supplier_id,
            cost_price,
            selling_price,
            quantity,
            reorder_level
        } = value;

        const result = await pool.query(
            `INSERT INTO products
            (name, sku, category_id, supplier_id,
             cost_price, selling_price, quantity, reorder_level)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                name,
                sku,
                category_id ?? null,
                supplier_id ?? null,
                cost_price,
                selling_price,
                quantity,
                reorder_level
            ]
        );

        res.status(201).json({
            message: 'Product created successfully',
            product: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Product SKU already exists'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Invalid category_id or supplier_id'
            });
        }

        console.error('Create product error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

const updateProduct = async (req, res) => {
    const client = await pool.connect();

    try {
        const productId = req.params.id;

        const { error, value } = productSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const {
            name,
            sku,
            category_id,
            supplier_id,
            cost_price,
            selling_price,
            quantity,
            reorder_level
        } = value;

        await client.query('BEGIN');

        // Set stock movement details for the trigger
        await client.query(
            `SELECT
                set_config('app.stock_reason', $1, true),
                set_config('app.user_id', $2, true)`,
            ['Product updated', String(req.user.id)]
        );

        const result = await client.query(
            `UPDATE products
             SET name = $1,
                 sku = $2,
                 category_id = $3,
                 supplier_id = $4,
                 cost_price = $5,
                 selling_price = $6,
                 quantity = $7,
                 reorder_level = $8,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $9
             RETURNING *`,
            [
                name,
                sku,
                category_id ?? null,
                supplier_id ?? null,
                cost_price,
                selling_price,
                quantity,
                reorder_level,
                productId
            ]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Product not found'
            });
        }

        await client.query('COMMIT');

        res.status(200).json({
            message: 'Product updated successfully',
            product: result.rows[0]
        });

    } catch (error) {
        await client.query('ROLLBACK');

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Product SKU already exists'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Invalid category_id or supplier_id'
            });
        }

        console.error('Update product error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });

    } finally {
        client.release();
    }
};

const deleteProduct = async (req, res) => {
    try {
        const productId = req.params.id;

        const result = await pool.query(
            `DELETE FROM products
             WHERE id = $1
             RETURNING *`,
            [productId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.status(200).json({
            message: 'Product deleted successfully',
            product: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23503') {
            return res.status(409).json({
                message: 'Cannot delete product because it is linked to existing records'
            });
        }

        console.error('Delete product error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
};
