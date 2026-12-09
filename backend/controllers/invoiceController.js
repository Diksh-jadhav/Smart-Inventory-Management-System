
const pool = require('../config/db');
const PDFDocument = require('pdfkit');

// Generate PDF invoice for an order
const generateInvoice = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate order ID
        if (!/^\d+$/.test(id) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID'
            });
        }

        // Fetch order and customer details
        const orderResult = await pool.query(
            `SELECT
                o.id AS order_id,
                o.total_amount,
                o.status,
                o.created_at,
                c.name AS customer_name,
                c.phone AS customer_phone,
                c.email AS customer_email,
                c.address AS customer_address,
                u.name AS staff_name
             FROM orders o
             LEFT JOIN customers c ON o.customer_id = c.id
             LEFT JOIN users u ON o.user_id = u.id
             WHERE o.id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        const order = orderResult.rows[0];

        // Fetch order items
        const itemsResult = await pool.query(
            `SELECT
                p.name AS product_name,
                oi.quantity,
                oi.unit_price,
                oi.subtotal
             FROM order_items oi
             JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = $1
             ORDER BY oi.id`,
            [id]
        );

        // Create PDF
        const doc = new PDFDocument({
            size: 'A4',
            margin: 50
        });

        res.setHeader(
            'Content-Type',
            'application/pdf'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename=invoice-${id}.pdf`
        );

        doc.pipe(res);

        // Invoice heading
        doc.fontSize(24)
            .font('Helvetica-Bold')
            .text('SMART INVENTORY', { align: 'center' });

        doc.moveDown(0.5);

        doc.fontSize(18)
            .text('TAX INVOICE', { align: 'center' });

        doc.moveDown();

        // Order details
        doc.fontSize(11)
            .font('Helvetica')
            .text(`Invoice Number: INV-${order.order_id}`)
            .text(`Invoice Date: ${new Date(order.created_at).toLocaleDateString('en-IN')}`)
            .text(`Order Status: ${order.status}`);

        doc.moveDown();

        // Customer details
        doc.font('Helvetica-Bold')
            .text('Customer Details');

        doc.font('Helvetica')
            .text(`Name: ${order.customer_name || 'Walk-in Customer'}`)
            .text(`Phone: ${order.customer_phone || 'N/A'}`)
            .text(`Email: ${order.customer_email || 'N/A'}`)
            .text(`Address: ${order.customer_address || 'N/A'}`)
            .text(`Served By: ${order.staff_name || 'N/A'}`);

        doc.moveDown();

        // Product table headings
        const tableTop = doc.y;

        doc.font('Helvetica-Bold')
            .text('Product', 50, tableTop)
            .text('Qty', 280, tableTop)
            .text('Unit Price', 340, tableTop)
            .text('Subtotal', 450, tableTop);

        doc.moveDown();

        doc.moveTo(50, doc.y)
            .lineTo(545, doc.y)
            .stroke();

        doc.moveDown(0.5);

        // Product rows
        doc.font('Helvetica');

        for (const item of itemsResult.rows) {
            if (doc.y > 700) {
                doc.addPage();
            }

            const rowY = doc.y;

            doc.text(item.product_name, 50, rowY, {
                width: 220
            });

            doc.text(String(item.quantity), 280, rowY);

            doc.text(
                `Rs. ${Number(item.unit_price).toFixed(2)}`,
                340,
                rowY
            );

            doc.text(
                `Rs. ${Number(item.subtotal).toFixed(2)}`,
                450,
                rowY
            );

            doc.moveDown();
        }

        doc.moveDown();

        // Total amount
        doc.font('Helvetica-Bold')
            .fontSize(14)
            .text(
                `Grand Total: Rs. ${Number(order.total_amount).toFixed(2)}`,
                { align: 'right' }
            );

        doc.moveDown(2);

        // Footer
        doc.fontSize(11)
            .font('Helvetica')
            .text('Thank you for your purchase!', {
                align: 'center'
            });

        doc.text('Smart Inventory Management System', {
            align: 'center'
        });

        doc.end();

    } catch (error) {
        console.error('Invoice generation error:', error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: 'Failed to generate invoice'
            });
        }
    }
};

module.exports = {
    generateInvoice
};
