
const pool = require('../config/db');
const Joi = require('joi');

// Customer validation schema
const customerSchema = Joi.object({
    name: Joi.string().trim().min(2).max(150).required(),
    phone: Joi.string().max(20).allow('', null).optional(),
    email: Joi.string().email().max(150).allow('', null).optional(),
    address: Joi.string().allow('', null).optional()
});

// Get customers with pagination and search
const getCustomers = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 50, 1),
            100
        );

        const search = (req.query.search || '').trim();
        const offset = (page - 1) * limit;

        let searchCondition = '';
        let queryParams = [];
        
        if (search) {
            searchCondition = `
                WHERE name ILIKE $1
                   OR phone ILIKE $1
                   OR email ILIKE $1
            `;
            queryParams.push(`%${search}%`);
        }

        const limitPosition = queryParams.length + 1;
        const offsetPosition = queryParams.length + 2;

        const result = await pool.query(
            `SELECT *
             FROM customers
             ${searchCondition}
             ORDER BY id ASC
             LIMIT $${limitPosition}
             OFFSET $${offsetPosition}`,
            [...queryParams, limit, offset]
        );

        const countResult = await pool.query(
            `SELECT COUNT(*)
             FROM customers
             ${searchCondition}`,
            queryParams
        );

        const totalCustomers = Number(countResult.rows[0].count);

        return res.status(200).json({
            message: 'Customers fetched successfully',
            count: result.rows.length,
            totalCustomers,
            currentPage: page,
            totalPages: Math.ceil(totalCustomers / limit),
            customers: result.rows
        });

    } catch (error) {
        console.error('Get customers error:', error.message);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Create customer
const createCustomer = async (req, res) => {
    try {
        const { error, value } = customerSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { name, phone, email, address } = value;

        const result = await pool.query(
            `INSERT INTO customers
             (name, phone, email, address)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                name,
                phone || null,
                email || null,
                address || null
            ]
        );

        return res.status(201).json({
            message: 'Customer created successfully',
            customer: result.rows[0]
        });

    } catch (error) {
        console.error('Create customer error:', error.message);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Update customer
const updateCustomer = async (req, res) => {
    try {
        const customerId = req.params.id;

        const { error, value } = customerSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { name, phone, email, address } = value;

        const result = await pool.query(
            `UPDATE customers
             SET name = $1,
                 phone = $2,
                 email = $3,
                 address = $4
             WHERE id = $5
             RETURNING *`,
            [
                name,
                phone || null,
                email || null,
                address || null,
                customerId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Customer not found'
            });
        }

        return res.status(200).json({
            message: 'Customer updated successfully',
            customer: result.rows[0]
        });

    } catch (error) {
        console.error('Update customer error:', error.message);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Delete customer
const deleteCustomer = async (req, res) => {
    try {
        const customerId = req.params.id;

        const result = await pool.query(
            `DELETE FROM customers
             WHERE id = $1
             RETURNING *`,
            [customerId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Customer not found'
            });
        }

        return res.status(200).json({
            message: 'Customer deleted successfully',
            customer: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23503') {
            return res.status(409).json({
                message: 'Cannot delete customer because they have existing orders'
            });
        }

        console.error('Delete customer error:', error.message);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = {
    getCustomers,
    createCustomer,
    updateCustomer,
    deleteCustomer
};
