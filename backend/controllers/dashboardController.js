
const pool = require('../config/db');

const getDashboardData = async (req, res) => {
    try {
        const [
            productResult,
            orderResult,
            customerResult,
            revenueResult,
            monthlySalesResult,
            recentOrdersResult,
            userResult
        ] = await Promise.all([

            // Total products
            pool.query(`
                SELECT COUNT(*) AS total_products
                FROM products
            `),

            // Total orders
            pool.query(`
                SELECT COUNT(*) AS total_orders
                FROM orders
            `),

            // Total customers
            pool.query(`
                SELECT COUNT(*) AS total_customers
                FROM customers
            `),

            // Revenue from completed orders
            pool.query(`
                SELECT COALESCE(SUM(total_amount), 0) AS total_revenue
                FROM orders
                WHERE status = 'completed'
            `),

            // Monthly sales for the last 7 months
            pool.query(`
                WITH months AS (
                    SELECT generate_series(
                        DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '6 months',
                        DATE_TRUNC('month', CURRENT_DATE),
                        INTERVAL '1 month'
                    ) AS month
                ),
                monthly_sales AS (
                    SELECT
                        DATE_TRUNC('month', created_at) AS month,
                        SUM(total_amount) AS sales
                    FROM orders
                    WHERE status = 'completed'
                      AND created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '6 months'
                      AND created_at < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
                    GROUP BY DATE_TRUNC('month', created_at)
                )
                SELECT
                    TO_CHAR(months.month, 'Mon') AS month,
                    COALESCE(monthly_sales.sales, 0) AS sales
                FROM months
                LEFT JOIN monthly_sales
                    ON months.month = monthly_sales.month
                ORDER BY months.month
            `),

            // Five most recent orders
            pool.query(`
                SELECT
                    o.id,
                    COALESCE(c.name, 'Walk-in Customer') AS customer,
                    o.created_at,
                    o.total_amount,
                    o.status
                FROM orders o
                LEFT JOIN customers c
                    ON o.customer_id = c.id
                ORDER BY o.created_at DESC, o.id DESC
                LIMIT 5
            `),

            // Logged-in user details
            pool.query(`
                SELECT id, name, email, role
                FROM users
                WHERE id = $1
            `, [req.user.id])
        ]);

        return res.status(200).json({
            success: true,
            message: 'Dashboard data fetched successfully.',
            stats: {
                totalProducts: Number(productResult.rows[0].total_products),
                totalOrders: Number(orderResult.rows[0].total_orders),
                totalCustomers: Number(customerResult.rows[0].total_customers),
                totalRevenue: Number(revenueResult.rows[0].total_revenue)
            },
            monthlySales: monthlySalesResult.rows,
            recentOrders: recentOrdersResult.rows,
            user: userResult.rows[0] || null
        });

    } catch (error) {
        console.error('Dashboard data error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data.'
        });
    }
};

module.exports = {
    getDashboardData
};
