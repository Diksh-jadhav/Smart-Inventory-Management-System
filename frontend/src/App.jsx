
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Orders from './pages/Orders';
import Payments from './pages/Payments';
import PurchaseOrders from './pages/PurchaseOrders';
import Reports from './pages/Reports';
import StockMovements from './pages/StockMovements';

function MainLayout({ children }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}

function ProtectedLayout({ children }) {
  return (
    <ProtectedRoute>
      <MainLayout>
        {children}
      </MainLayout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={
          <ProtectedLayout><Dashboard /></ProtectedLayout>
        } />

        <Route path="/products" element={
          <ProtectedLayout><Products /></ProtectedLayout>
        } />

        <Route path="/categories" element={
          <ProtectedLayout><Categories /></ProtectedLayout>
        } />

        <Route path="/customers" element={
          <ProtectedLayout><Customers /></ProtectedLayout>
        } />

        <Route path="/suppliers" element={
          <ProtectedLayout><Suppliers /></ProtectedLayout>
        } />

        <Route path="/orders" element={
          <ProtectedLayout><Orders /></ProtectedLayout>
        } />

        <Route path="/payments" element={
          <ProtectedLayout><Payments /></ProtectedLayout>
        } />

        <Route path="/purchase-orders" element={
          <ProtectedLayout><PurchaseOrders /></ProtectedLayout>
        } />

        <Route path="/reports" element={
          <ProtectedLayout><Reports /></ProtectedLayout>
        } />

        <Route path="/stock-movements" element={
          <ProtectedLayout><StockMovements /></ProtectedLayout>
        } />

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
