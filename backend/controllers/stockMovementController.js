
const pool = require('../config/db');

// Get stock movement history
const getStockMovements = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 50, 1),
            100
        );

        const offset = (page - 1) * limit;
        const search = (req.query.search || '').trim();
        const filter = req.query.filter || 'all';

        const conditions = [];
        const values = [];

        // Search by product, SKU, reason, or user
        if (search) {
            values.push(`%${search}%`);
            conditions.push(`
                (
                    p.name ILIKE $${values.length}
                    OR p.sku ILIKE $${values.length}
                    OR sm.reason ILIKE $${values.length}
                    OR u.name ILIKE $${values.length}
                )
            `);
        }

        // Filter stock added or reduced
        if (filter === 'in') {
            conditions.push('sm.change_quantity > 0');
        } else if (filter === 'out') {
            conditions.push('sm.change_quantity < 0');
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        // Fetch movements with product and user details
        const movementQuery = `
            SELECT
                sm.id,
                sm.product_id,
                p.name AS product,
                p.sku,
                sm.change_quantity AS change,
                sm.old_quantity,
                sm.new_quantity,
                sm.reason,
                COALESCE(u.name, 'System') AS "user",
                sm.created_at AS date
            FROM stock_movements sm
            JOIN products p ON sm.product_id = p.id
            LEFT JOIN users u ON sm.user_id = u.id
            ${whereClause}
            ORDER BY sm.created_at DESC, sm.id DESC
            LIMIT $${values.length + 1}
            OFFSET $${values.length + 2}
        `;

        const movementValues = [...values, limit, offset];

        const movementResult = await pool.query(
            movementQuery,
            movementValues
        );

        // Count filtered movements
        const countResult = await pool.query(
            `
            SELECT COUNT(*)::int AS count
            FROM stock_movements sm
            JOIN products p ON sm.product_id = p.id
            LEFT JOIN users u ON sm.user_id = u.id
            ${whereClause}
            `,
            values
        );

        // Calculate overall stock movement statistics
        const statsResult = await pool.query(`
            SELECT
                COUNT(*)::int AS total_movements,
                COALESCE(
                    SUM(change_quantity) FILTER (
                        WHERE change_quantity > 0
                    ), 0
                )::bigint AS total_in,
                COALESCE(
                    SUM(ABS(change_quantity)) FILTER (
                        WHERE change_quantity < 0
                    ), 0
                )::bigint AS total_out
            FROM stock_movements
        `);

        const count = countResult.rows[0].count;

        res.status(200).json({
            message: 'Stock movements fetched successfully',
            totalMovements: statsResult.rows[0].total_movements,
            totalIn: Number(statsResult.rows[0].total_in),
            totalOut: Number(statsResult.rows[0].total_out),
            count,
            currentPage: page,
            totalPages: Math.ceil(count / limit),
            movements: movementResult.rows
        });

    } catch (error) {
        console.error('Get stock movements error:', error);

        res.status(500).json({
            message: 'Server error while fetching stock movements'
        });
    }
};

module.exports = {
    getStockMovements
};
