# Smart Inventory & Order Management System

A full-stack web application for managing inventory, products, customers, suppliers, orders, payments, and stock movements. The system provides real-time dashboard analytics and sales reports using PostgreSQL.

## Features

- **Authentication:** User registration, login, JWT authentication, and role-based access.
- **Dashboard:** Total products, orders, customers, revenue, monthly sales chart, and recent orders.
- **Category Management:** Add, view, edit, and delete categories.
- **Supplier Management:** Manage supplier details and contact information.
- **Product Management:** Manage products, pricing, categories, suppliers, and stock quantities.
- **Customer Management:** Manage customer information.
- **Order Management:** Create orders, view order details, cancel orders, and update stock automatically.
- **Payment Management:** Record and track customer payments.
- **Purchase Orders:** Create, receive, and cancel purchase orders.
- **Stock Movements:** Track stock additions and deductions.
- **Reports:** Daily sales, product profit, and low-stock reports.
- **CSV Export:** Export report data as CSV files.
- **PDF Invoices:** Generate invoices for orders.

## Technology Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- Axios
- Recharts
- Lucide React

**Backend**
- Node.js
- Express.js
- PostgreSQL
- JWT
- bcrypt
- Joi
- PDFKit

## Project Structure

```text
Inventory_management/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── seed/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   └── package.json
│
├── database/
│   ├── schema.sql
│   └── sample_data.sql
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Diksh-jadhav/Smart-Inventory-Management-System.git
cd Smart-Inventory-Management-System
```

### 2. Database Setup

1. Install PostgreSQL.
2. Create a database named `smart_inventory`.
3. Execute the SQL files in the following order:

```text
database/schema.sql
database/sample_data.sql
```

### 3. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_inventory
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

Backend URL: `http://localhost:5000`

### 4. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Database Design

The application uses PostgreSQL with relational tables:

- users
- categories
- suppliers
- products
- customers
- orders
- order_items
- payments
- purchase_orders
- purchase_order_items
- stock_movements

Database features include foreign keys, constraints, indexes, views, and triggers for stock movement tracking.

## Security

- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API routes.
- Role-based authorization.
- Input validation using Joi.
- Parameterized SQL queries.
- Environment variables for sensitive configuration.

## Author

**Diksha Jadhav**

GitHub: https://github.com/Diksh-jadhav

## License

This project is developed for educational and portfolio purposes.