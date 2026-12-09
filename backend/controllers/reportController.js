
const pool = require('../config/db');

// Get daily sales report
const getDailySalesReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: 'startDate and endDate are required.'
            });
        }

        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

        if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
            return res.status(400).json({
                success: false,
                message: 'Dates must be in YYYY-MM-DD format.'
            });
        }

        if (
            Number.isNaN(Date.parse(startDate)) ||
            Number.isNaN(Date.parse(endDate)) ||
            startDate > endDate
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid date range.'
            });
        }

        const query = `
            SELECT
                DATE_TRUNC('day', created_at)::date AS sale_date,
                COUNT(*) AS total_orders,
                SUM(total_amount) AS total_sales
            FROM orders
            WHERE created_at >= $1::date
              AND created_at < ($2::date + INTERVAL '1 day')
              AND status = 'completed'
            GROUP BY DATE_TRUNC('day', created_at)
            ORDER BY sale_date;
        `;

        const result = await pool.query(query, [
            startDate,
            endDate
        ]);

        return res.status(200).json({
            success: true,
            message: 'Daily sales report fetched successfully.',
            totalDays: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        console.error('Daily sales report error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch daily sales report.'
        });
    }
};

// Get product profit report
const getProductProfitReport = async (req, res) => {
    try {
        const query = `
            SELECT
                product_id,
                product_name,
                units_sold,
                total_revenue,
                total_cost,
                total_profit
            FROM product_profit_view
            ORDER BY total_profit DESC;
        `;

        const result = await pool.query(query);

        return res.status(200).json({
            success: true,
            message: 'Product profit report fetched successfully.',
            totalProducts: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        console.error('Product profit report error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch product profit report.'
        });
    }
};

// Get low stock report
const getLowStockReport = async (req, res) => {
    try {
        const query = `
            SELECT
                id,
                name,
                sku,
                quantity,
                reorder_level
            FROM low_stock_view
            ORDER BY quantity ASC;
        `;

        const result = await pool.query(query);

        return res.status(200).json({
            success: true,
            message: 'Low stock report fetched successfully.',
            totalProducts: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        console.error('Low stock report error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch low stock report.'
        });
    }
};


module.exports = {
    getDailySalesReport,
    getProductProfitReport,
    getLowStockReport
};
