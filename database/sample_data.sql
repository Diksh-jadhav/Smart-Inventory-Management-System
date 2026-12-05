
-- =========================================
-- SMART INVENTORY MANAGEMENT SYSTEM
-- SAMPLE DATA
-- =========================================

-- 1. USERS
-- These are demo password hashes, not real login credentials.
INSERT INTO users (name, email, password_hash, role)
VALUES
('Admin User', 'admin@inventory.com', 'demo_hash_admin', 'admin'),
('Staff User', 'staff@inventory.com', 'demo_hash_staff', 'staff');

-- 2. CATEGORIES
INSERT INTO categories (name, description)
VALUES
('Electronics', 'Electronic products'),
('Clothing', 'Clothing and fashion products'),
('Grocery', 'Daily grocery products'),
('Furniture', 'Home and office furniture'),
('Stationery', 'Office and school supplies');

-- 3. SUPPLIERS
INSERT INTO suppliers (name, contact_person, phone, email, address)
VALUES
('Tech World', 'Rahul Sharma', '9876543210', 'tech@example.com', 'Pune'),
('Fashion Hub', 'Priya Patil', '9876543211', 'fashion@example.com', 'Mumbai'),
('Daily Needs', 'Amit Shah', '9876543212', 'daily@example.com', 'Nashik');

-- 4. PRODUCTS
INSERT INTO products
(name, sku, category_id, supplier_id, cost_price, selling_price, quantity, reorder_level)
VALUES
('Laptop', 'ELEC001', 1, 1, 40000, 50000, 20, 5),
('Mouse', 'ELEC002', 1, 1, 300, 500, 50, 10),
('Keyboard', 'ELEC003', 1, 1, 500, 800, 30, 10),
('T-Shirt', 'CLO001', 2, 2, 250, 450, 40, 10),
('Jeans', 'CLO002', 2, 2, 700, 1200, 25, 5),
('Rice 5kg', 'GRO001', 3, 3, 200, 280, 60, 15),
('Sugar 1kg', 'GRO002', 3, 3, 35, 45, 100, 20),
('Office Chair', 'FUR001', 4, 1, 2500, 4000, 12, 3),
('Notebook', 'STA001', 5, 3, 30, 50, 80, 20),
('Pen', 'STA002', 5, 3, 5, 10, 200, 50);

-- 5. CUSTOMERS
INSERT INTO customers (name, phone, email, address)
VALUES
('Aarav Patil', '9000000001', 'aarav@example.com', 'Pune'),
('Sneha Jadhav', '9000000002', 'sneha@example.com', 'Nashik'),
('Rohan Sharma', '9000000003', 'rohan@example.com', 'Mumbai'),
('Ananya Deshmukh', '9000000004', 'ananya@example.com', 'Pune');

-- 6. ORDERS
INSERT INTO orders (customer_id, user_id, total_amount, status)
VALUES
(1, 1, 50500, 'completed'),
(2, 2, 1700, 'completed'),
(3, 1, 1200, 'completed');

-- 7. ORDER ITEMS
INSERT INTO order_items
(order_id, product_id, quantity, cost_price, unit_price, subtotal)
VALUES
(1, 1, 1, 40000, 50000, 50000),
(1, 2, 1, 300, 500, 500),
(2, 3, 1, 500, 800, 800),
(2, 4, 0 , 2, 250, 450, 900),
(3, 5, 1, 700, 1200, 1200);

-- 8. PAYMENTS
INSERT INTO payments
(order_id, amount, payment_method, payment_status, transaction_reference)
VALUES
(1, 50500, 'upi', 'completed', 'TXN1001'),
(2, 1700, 'cash', 'completed', 'TXN1002'),
(3, 1200, 'card', 'completed', 'TXN1003');

-- 9. PURCHASE ORDERS
INSERT INTO purchase_orders (supplier_id, user_id, total_amount, status)
VALUES
(1, 1, 40300, 'received'),
(2, 2, 7000, 'pending');

-- 10. PURCHASE ORDER ITEMS
INSERT INTO purchase_order_items
(purchase_order_id, product_id, quantity, unit_cost, subtotal)
VALUES
(1, 1, 1, 40000, 40000),
(1, 2, 1, 300, 300),
(2, 4, 20, 250, 5000),
(2, 5, 2, 1000, 2000);

-- 11. INITIAL STOCK MOVEMENTS
-- Initial stock is recorded manually because the trigger
-- only records UPDATE operations on products.
INSERT INTO stock_movements
(product_id, change_quantity, old_quantity, new_quantity, reason, user_id)
VALUES
(1, 20, 0, 20, 'Initial stock', 1),
(2, 50, 0, 50, 'Initial stock', 1),
(3, 30, 0, 30, 'Initial stock', 1),
(4, 40, 0, 40, 'Initial stock', 1),
(5, 25, 0, 25, 'Initial stock', 1),
(6, 60, 0, 60, 'Initial stock', 1),
(7, 100, 0, 100, 'Initial stock', 1),
(8, 12, 0, 12, 'Initial stock', 1),
(9, 80, 0, 80, 'Initial stock', 1),
(10, 200, 0, 200, 'Initial stock', 1);
