const pool = require('../config/db');
const Joi = require('joi');

// Validation schema
const categorySchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().allow('', null).optional()
});

// Get all categories
const getCategories = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM categories ORDER BY id ASC'
        );

        res.status(200).json({
            message: 'Categories fetched successfully',
            categories: result.rows
        });

    } catch (error) {
        console.error('Get categories error:', error.message);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Create category
const createCategory = async (req, res) => {
    try {
        const { error, value } = categorySchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { name, description } = value;

        const result = await pool.query(
            `INSERT INTO categories (name, description)
             VALUES ($1, $2)
             RETURNING *`,
            [name, description || null]
        );

        res.status(201).json({
            message: 'Category created successfully',
            category: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Category already exists'
            });
        }

        console.error('Create category error:', error.message);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const { error, value } = categorySchema.validate(req.body);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const { name, description } = value;

        const result = await pool.query(
            `UPDATE categories
             SET name = $1, description = $2
             WHERE id = $3
             RETURNING *`,
            [name, description || null, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        res.status(200).json({
            message: 'Category updated successfully',
            category: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Category name already exists'
            });
        }

        console.error('Update category error:', error.message);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM categories WHERE id = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        res.status(200).json({
            message: 'Category deleted successfully',
            category: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23503') {
            return res.status(409).json({
                message: 'Cannot delete category because products are linked to it'
            });
        }

        console.error('Delete category error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};


module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};