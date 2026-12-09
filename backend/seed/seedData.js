
const { faker } = require('@faker-js/faker');
const pool = require('../config/db');

// Generate reproducible data
faker.seed(2026);

const generateCustomer = () => ({
    name: faker.person.fullName(),
    phone: faker.string.numeric(10),
    email: faker.internet.email().toLowerCase(),
    address: faker.location.streetAddress()
});

const generateSupplier = () => ({
    name: faker.company.name(),
    contact_person: faker.person.fullName(),
    phone: faker.string.numeric(10),
    email: faker.internet.email().toLowerCase(),
    address: faker.location.streetAddress()
});

const generateProduct = (categoryIds, supplierIds, index) => {
    const costPrice = faker.number.int({ min: 100, max: 50000 });

    return {
        name: faker.commerce.productName(),
        sku: `SEED-${String(index).padStart(6, '0')}`,
        category_id: faker.helpers.arrayElement(categoryIds),
        supplier_id: faker.helpers.arrayElement(supplierIds),
        cost_price: costPrice,
        selling_price: Math.round(costPrice * faker.number.float({
            min: 1.15,
            max: 1.8,
            fractionDigits: 2
        })),
        quantity: faker.number.int({ min: 10, max: 500 }),
        reorder_level: faker.number.int({ min: 5, max: 30 })
    };
};


const generateOrder = (customerIds, userIds, product) => {
    const quantity = faker.number.int({ min: 1, max: 5 });
    const unitPrice = Number(product.selling_price);
    const totalAmount = quantity * unitPrice;

    return {
        order: {
            customer_id: faker.helpers.arrayElement(customerIds),
            user_id: faker.helpers.arrayElement(userIds),
            total_amount: totalAmount,
            status: 'completed',
            created_at: faker.date.between({
                from: '2025-01-01T00:00:00.000Z',
                to: '2026-12-08T23:59:59.000Z'
            })
        },
        item: {
            product_id: product.id,
            quantity,
            cost_price: Number(product.cost_price),
            unit_price: unitPrice,
            subtotal: totalAmount
        }
    };
};


const generatePayment = (order, remainingAmount) => {
    return {
        order_id: order.id,
        amount: Number(remainingAmount),
        payment_method: faker.helpers.arrayElement([
            'cash',
            'card',
            'upi',
            'bank_transfer'
        ]),
        payment_status: 'completed',
        transaction_reference: `FAKER-${faker.string.uuid()}`,
        paid_at: order.created_at
    };
};


const insertInBatches = async (tableName, columns, records, batchSize = 500) => {
    if (records.length === 0) return;

    for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);

        const values = [];
        const placeholders = batch.map((record, rowIndex) => {
            const rowPlaceholders = columns.map((column, colIndex) => {
                values.push(record[column]);
                return `$${rowIndex * columns.length + colIndex + 1}`;
            });

            return `(${rowPlaceholders.join(', ')})`;
        });

        const query = `
            INSERT INTO ${tableName} (${columns.join(', ')})
            VALUES ${placeholders.join(', ')}
        `;

        await pool.query(query, values);

        console.log(
            `${tableName}: ${Math.min(i + batch.length, records.length)} / ${records.length} inserted`
        );
    }
};

const getReferenceData = async () => {
    const [categories, suppliers, users] = await Promise.all([
        pool.query('SELECT id FROM categories'),
        pool.query('SELECT id FROM suppliers'),
        pool.query("SELECT id FROM users WHERE role IN ('admin', 'staff')")
    ]);

    return {
        categoryIds: categories.rows.map(row => Number(row.id)),
        supplierIds: suppliers.rows.map(row => Number(row.id)),
        userIds: users.rows.map(row => Number(row.id))
    };
};

const seedCustomers = async (count = 10000) => {
    console.log(`Generating ${count} customers...`);

    const customers = Array.from(
        { length: count },
        () => generateCustomer()
    );

    await insertInBatches(
        'customers',
        ['name', 'phone', 'email', 'address'],
        customers
    );

    console.log('Customer seeding completed!');
};

const seedProducts = async (count = 10000) => {
    console.log(`Generating ${count} products...`);

    const { categoryIds, supplierIds } = await getReferenceData();

    if (categoryIds.length === 0 || supplierIds.length === 0) {
        throw new Error('Categories or suppliers not found.');
    }

    const products = Array.from(
        { length: count },
        (_, index) => generateProduct(categoryIds, supplierIds, index + 1)
    );

    await insertInBatches(
        'products',
        [
            'name',
            'sku',
            'category_id',
            'supplier_id',
            'cost_price',
            'selling_price',
            'quantity',
            'reorder_level'
        ],
        products
    );

    

    console.log('Product seeding completed!');
};


const seedOrders = async (count = 10000) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        console.log(`Starting generation of ${count} sales orders...`);

        // Fetch valid customers and users
        const [customers, users] = await Promise.all([
            client.query('SELECT id FROM customers'),
            client.query(
                "SELECT id FROM users WHERE role IN ('admin', 'staff')"
            )
        ]);

        const customerIds = customers.rows.map(row => Number(row.id));
        const userIds = users.rows.map(row => Number(row.id));

        if (!customerIds.length || !userIds.length) {
            throw new Error('Customers or users are missing.');
        }

        // Start transaction
        await client.query('BEGIN');
        transactionStarted = true;

        // Lock products having at least 5 units in stock
        const productsResult = await client.query(
            `SELECT id, cost_price, selling_price, quantity
             FROM products
             WHERE quantity >= 5
             ORDER BY id
             FOR UPDATE`
        );

        // Shuffle products to generate varied sales
        const availableProducts = faker.helpers.shuffle(
            productsResult.rows
        );

        if (availableProducts.length < count) {
            throw new Error(
                `Not enough products in stock.
                 Required: ${count}
                 Available: ${availableProducts.length}`
            );
        }

        // Generate orders using different products
        for (let i = 1; i <= count; i++) {

            const product = availableProducts[i - 1];

            // Generate order and order item
            const { order, item } = generateOrder(
                customerIds,
                userIds,
                product
            );

            // Insert order
            const orderResult = await client.query(
                `INSERT INTO orders
                    (customer_id, user_id, total_amount, status, created_at)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING id`,
                [
                    order.customer_id,
                    order.user_id,
                    order.total_amount,
                    order.status,
                    order.created_at
                ]
            );

            const orderId = orderResult.rows[0].id;

            // Insert order item
            await client.query(
                `INSERT INTO order_items
                    (order_id, product_id, quantity,
                     cost_price, unit_price, subtotal)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    orderId,
                    item.product_id,
                    item.quantity,
                    item.cost_price,
                    item.unit_price,
                    item.subtotal
                ]
            );

            // Set stock movement information for trigger
            await client.query(
                `SELECT set_config(
                    'app.stock_reason',
                    'Faker seed order',
                    true
                )`
            );

            await client.query(
                `SELECT set_config('app.user_id', $1, true)`,
                [String(order.user_id)]
            );

            // Reduce product stock
            await client.query(
                `UPDATE products
                 SET quantity = quantity - $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [item.quantity, product.id]
            );

            // Display progress
            if (i % 500 === 0) {
                console.log(`${i} / ${count} orders processed`);
            }
        }

        // Commit transaction
        await client.query('COMMIT');
        transactionStarted = false;

        console.log('Sales order seeding completed successfully!');

    } catch (error) {

        // Roll back all changes if anything fails
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error('Order seeding failed:', error.message);
        throw error;

    } finally {
        client.release();
    }
};
const seedPayments = async () => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        console.log('Starting payment seeding...');

        await client.query('BEGIN');
        transactionStarted = true;

        // Fetch generated completed orders and their existing payments
        const ordersResult = await client.query(`
            SELECT
                o.id,
                o.total_amount,
                o.created_at,
                COALESCE(
                    SUM(p.amount) FILTER (
                        WHERE p.payment_status = 'completed'
                    ), 0
                ) AS paid_amount
            FROM orders o
            LEFT JOIN payments p ON p.order_id = o.id
            WHERE o.id > 5
              AND o.status = 'completed'
            GROUP BY o.id
            ORDER BY o.id
        `);

        const payments = [];

        for (const order of ordersResult.rows) {
            const remainingAmount =
                Number(order.total_amount) - Number(order.paid_amount);

            if (remainingAmount <= 0) {
                continue;
            }

            payments.push(
                generatePayment(order, remainingAmount)
            );
        }

        console.log(`Preparing ${payments.length} payments...`);

        // Insert payments in batches of 500
        const batchSize = 500;

        for (let i = 0; i < payments.length; i += batchSize) {
            const batch = payments.slice(i, i + batchSize);
            const values = [];

            const placeholders = batch.map((payment, index) => {
                const offset = index * 6;

                values.push(
                    payment.order_id,
                    payment.amount,
                    payment.payment_method,
                    payment.payment_status,
                    payment.transaction_reference,
                    payment.paid_at
                );

                return `(
                    $${offset + 1},
                    $${offset + 2},
                    $${offset + 3},
                    $${offset + 4},
                    $${offset + 5},
                    $${offset + 6}
                )`;
            });

            await client.query(
                `INSERT INTO payments (
                    order_id,
                    amount,
                    payment_method,
                    payment_status,
                    transaction_reference,
                    paid_at
                )
                VALUES ${placeholders.join(', ')}`,
                values
            );

            console.log(
                `Payments inserted: ${Math.min(i + batch.length, payments.length)} / ${payments.length}`
            );
        }

        await client.query('COMMIT');
        transactionStarted = false;

        console.log('Payment seeding completed successfully!');

    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error('Payment seeding failed:', error.message);
        throw error;

    } finally {
        client.release();
    }
};








console.log('Faker seed script initialized.');

module.exports = {
    generateCustomer,
    generateSupplier,
    generateProduct,
    generateOrder,
    generatePayment,
    insertInBatches,
    getReferenceData,
    seedCustomers,
    seedProducts,
    seedOrders,
    seedPayments
};
