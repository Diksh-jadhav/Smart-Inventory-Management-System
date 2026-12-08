
const pool = require('../config/db');
const Joi = require('joi');

// Validation schema
const supplierSchema = Joi.object({
    name: Joi.string().trim().min(2).max(150).required(),
    contact_person: Joi.string().max(100).allow('', null).optional(),
    phone: Joi.string().max(20).allow('', null).optional(),
    email: Joi.string().email().max(150).allow('', null).optional(),
    address: Joi.string().allow('', null).optional()
});

// Get all suppliers
const getSuppliers = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM suppliers ORDER BY id ASC'
        );

        res.status(200).json({
            message: 'Suppliers fetched successfully',
            suppliers: result.rows
        });

    } catch (error) {
        console.error('Get suppliers error:', error.message);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Create supplier
const createSupplier = async (req, res) => {
    try {
        const { error, value } = supplierSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const {
            name,
            contact_person,
            phone,
            email,
            address
        } = value;

        const result = await pool.query(
            `INSERT INTO suppliers
            (name, contact_person, phone, email, address)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                name,
                contact_person || null,
                phone || null,
                email || null,
                address || null
            ]
        );

        res.status(201).json({
            message: 'Supplier created successfully',
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error('Create supplier error:', error.message);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

const updateSupplier = async (req, res) => {
    try {
        const { id } = req.params;

        const { error, value } = supplierSchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const {
            name,
            contact_person,
            phone,
            email,
            address
        } = value;

        const result = await pool.query(
            `UPDATE suppliers
             SET name = $1,
                 contact_person = $2,
                 phone = $3,
                 email = $4,
                 address = $5
             WHERE id = $6
             RETURNING *`,
            [
                name,
                contact_person || null,
                phone || null,
                email || null,
                address || null,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Supplier not found'
            });
        }

        res.status(200).json({
            message: 'Supplier updated successfully',
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error('Update supplier error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

const deleteSupplier = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM suppliers WHERE id = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Supplier not found'
            });
        }

        res.status(200).json({
            message: 'Supplier deleted successfully',
            supplier: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23503') {
            return res.status(409).json({
                message: 'Cannot delete supplier because products or purchase orders are linked to it'
            });
        }

        console.error('Delete supplier error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};



module.exports = {
    getSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier
};
