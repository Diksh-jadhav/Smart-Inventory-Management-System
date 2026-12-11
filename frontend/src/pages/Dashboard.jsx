
import { useEffect, useState } from 'react';

import {
  Package,
  ShoppingCart,
  Users,
  Bell,
  Search,
  TrendingUp,
  IndianRupee,
  RefreshCw
} from 'lucide-react';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

import API from '../services/authService';

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })}`;

const formatDate = (value) => {
  if (!value) return '-';

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalRevenue: 0
  });

  const [salesData, setSalesData] = useState([]);
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');

      if (!token) {
        setError('Please login again to view your dashboard.');
        return;
      }

      const response = await API.get('/dashboard', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = response.data;

      setStats(data.stats || {});
      setSalesData(
        (data.monthlySales || []).map(item => ({
          month: item.month,
          sales: Number(item.sales || 0)
        }))
      );
      setOrders(data.recentOrders || []);
      setUser(data.user || null);

    } catch (err) {
      console.error('Dashboard fetching error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const statCards = [
    {
      title: 'Total Products',
      value: Number(stats.totalProducts || 0).toLocaleString('en-IN'),
      change: 'Inventory items',
      icon: Package,
      color: 'bg-blue-100 text-blue-600'
    },
    {
      title: 'Total Orders',
      value: Number(stats.totalOrders || 0).toLocaleString('en-IN'),
      change: 'Orders recorded',
      icon: ShoppingCart,
      color: 'bg-purple-100 text-purple-600'
    },
    {
      title: 'Total Customers',
      value: Number(stats.totalCustomers || 0).toLocaleString('en-IN'),
      change: 'Registered customers',
      icon: Users,
      color: 'bg-green-100 text-green-600'
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      change: 'Completed orders',
      icon: IndianRupee,
      color: 'bg-orange-100 text-orange-600'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 px-5 md:px-8 py-4 flex items-center justify-between gap-4">

        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Dashboard
          </h2>
          <p className="text-sm text-slate-500">
            Welcome back! Here's your business overview.
          </p>
        </div>

        <div className="flex items-center gap-4">

          <div className="hidden sm:flex items-center bg-slate-100 rounded-lg px-3 py-2">
            <Search size={18} className="text-slate-400" />
            <input
              type="text"
              placeholder="Search..."
              className="bg-transparent outline-none px-2 w-28 text-sm"
            />
          </div>

          <button className="relative text-slate-600">
            <Bell size={22} />
          </button>

          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user?.name || 'User'}
              </p>
              <p className="text-xs text-slate-500 capitalize">
                {user?.role || 'Staff'}
              </p>
            </div>
          </div>

        </div>
      </header>

      {/* Dashboard Content */}
      <div className="p-5 md:p-8">

        <div className="mb-7 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-800">
              Business Overview
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Monitor your inventory, orders and sales performance.
            </p>
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="mb-5 rounded-lg bg-white p-5 text-center text-slate-500 shadow-sm">
            Loading dashboard data...
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="bg-white rounded-xl p-5 shadow-sm border border-slate-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-slate-500">
                    {stat.title}
                  </p>

                  <div className={`p-3 rounded-lg ${stat.color}`}>
                    <Icon size={22} />
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-slate-800">
                  {stat.value}
                </h3>

                <div className="flex items-center gap-1 mt-2 text-sm text-slate-500">
                  <TrendingUp size={15} />
                  {stat.change}
                </div>
              </div>
            );
          })}

        </div>

        
{/* Sales Chart */}
<div className="bg-white rounded-xl p-5 md:p-6 shadow-sm border border-slate-200 mb-8">

  <div className="mb-6">
    <h3 className="font-bold text-lg text-slate-800">
      Sales Overview
    </h3>
    <p className="text-sm text-slate-500">
      Monthly sales performance - Last 7 months
    </p>
  </div>

  <div className="w-full h-80">
    {salesData.length === 0 ? (
      <div className="flex h-full items-center justify-center text-sm text-slate-500">
        No sales data available.
      </div>
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={salesData}
          margin={{ top: 10, right: 20, left: 25, bottom: 5 }}
        >
          <defs>
            <linearGradient id="salesColor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" vertical={false} />

          <XAxis
            dataKey="month"
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />

          <YAxis
            width={85}
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) =>
              value >= 10000000
                ? `₹${(value / 10000000).toFixed(1)}Cr`
                : value >= 100000
                ? `₹${(value / 100000).toFixed(1)}L`
                : `₹${(value / 1000).toFixed(0)}K`
            }
          />

          <Tooltip
            formatter={(value) => [
              formatCurrency(value),
              'Sales'
            ]}
          />

          <Area
            type="monotone"
            dataKey="sales"
            name="Sales"
            stroke="#2563eb"
            strokeWidth={3}
            fill="url(#salesColor)"
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    )}
  </div>
</div>


        {/* Recent Orders */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

          <div className="p-5 md:p-6 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg text-slate-800">
                Recent Orders
              </h3>
              <p className="text-sm text-slate-500">
                Latest customer transactions
              </p>
            </div>

            <button
              onClick={() => window.location.href = '/orders'}
              className="text-blue-600 text-sm font-semibold"
            >
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 text-sm">
                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">

                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                      #{order.id}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {order.customer}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                      {formatCurrency(order.total_amount)}
                    </td>

                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                        order.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : order.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {order.status}
                      </span>
                    </td>

                  </tr>
                ))}

                {orders.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                      No recent orders found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Dashboard;
