
import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, IndianRupee, Package, AlertTriangle,
  Download, CalendarDays, RefreshCw
} from 'lucide-react';

import API from '../services/authService';

function getToday() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');
}

function getMonthStart() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
}

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })}`;

const formatDate = (value) => {
  if (!value) return '-';

  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split('-');

  return `${day}/${month}/${year}`;
};

function SummaryCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>
        <div className={`rounded-lg p-2 ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h2 className="mt-3 text-2xl font-bold text-gray-800">{value}</h2>
    </div>
  );
}

function Reports() {
  const [activeReport, setActiveReport] = useState('sales');

  const [startDate, setStartDate] = useState(getMonthStart);
  const [endDate, setEndDate] = useState(getToday);

  const [salesData, setSalesData] = useState([]);
  const [profitData, setProfitData] = useState([]);
  const [lowStockData, setLowStockData] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const tabs = [
    { id: 'sales', label: 'Daily Sales' },
    { id: 'profit', label: 'Product Profit' },
    { id: 'stock', label: 'Low Stock' }
  ];

  // Fetch all reports from the backend
  const fetchReports = async () => {
    if (!startDate || !endDate) {
      setError('Please select both start date and end date.');
      return;
    }

    if (startDate > endDate) {
      setError('Start date cannot be after end date.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');

      if (!token) {
        setError('Session expired. Please login again.');
        return;
      }

      const config = {
        headers: {
          Authorization: `Bearer ${token}`
        }
      };

      const [salesResponse, profitResponse, stockResponse] =
        await Promise.all([
          API.get(
            `/reports/daily-sales?startDate=${startDate}&endDate=${endDate}`,
            config
          ),
          API.get('/reports/product-profit', config),
          API.get('/reports/low-stock', config)
        ]);

      setSalesData(salesResponse.data.data || []);
      setProfitData(profitResponse.data.data || []);
      setLowStockData(stockResponse.data.data || []);

    } catch (err) {
      console.error('Reports fetching error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to fetch reports. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [startDate, endDate]);

  // Calculate summary values
  const totalSales = useMemo(
    () => salesData.reduce(
      (sum, item) => sum + Number(item.total_sales || 0),
      0
    ),
    [salesData]
  );

  const totalOrders = useMemo(
    () => salesData.reduce(
      (sum, item) => sum + Number(item.total_orders || 0),
      0
    ),
    [salesData]
  );

  const totalProfit = useMemo(
    () => profitData.reduce(
      (sum, item) => sum + Number(item.total_profit || 0),
      0
    ),
    [profitData]
  );

  // Prepare chart data
  const chartData = salesData.map(item => ({
    day: formatDate(item.sale_date),
    sales: Number(item.total_sales || 0)
  }));

  // CSV download helper
  const downloadCSV = (headers, rows, filename) => {
    const escapeCSV = (value) => {
      const text = String(value ?? '');
      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    const blob = new Blob(
      ['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `${activeReport}-report.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    if (activeReport === 'sales') {
      downloadCSV(
        ['Date', 'Total Orders', 'Total Sales'],
        salesData.map(item => [
          formatDate(item.sale_date),
          item.total_orders,
          item.total_sales
        ]),
        'sales-report.csv'
      );
    } else if (activeReport === 'profit') {
      downloadCSV(
        ['Product', 'Units Sold', 'Revenue', 'Cost', 'Profit'],
        profitData.map(item => [
          item.product_name,
          item.units_sold,
          item.total_revenue,
          item.total_cost,
          item.total_profit
        ]),
        'product-profit-report.csv'
      );
    } else {
      downloadCSV(
        ['Product', 'SKU', 'Quantity', 'Reorder Level'],
        lowStockData.map(item => [
          item.name,
          item.sku,
          item.quantity,
          item.reorder_level
        ]),
        'low-stock-report.csv'
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Reports & Analytics
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Monitor actual sales, profits and inventory performance.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={fetchReports}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={exportCSV}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Download size={17} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Total Sales (Selected Period)"
            value={formatCurrency(totalSales)}
            icon={IndianRupee}
            color="bg-green-100 text-green-600"
          />

          <SummaryCard
            title="Total Orders (Selected Period)"
            value={totalOrders.toLocaleString('en-IN')}
            icon={Package}
            color="bg-blue-100 text-blue-600"
          />

          <SummaryCard
            title="Total Profit (All Time)"
            value={formatCurrency(totalProfit)}
            icon={TrendingUp}
            color="bg-purple-100 text-purple-600"
          />

          <SummaryCard
            title="Low Stock Products"
            value={lowStockData.length.toLocaleString('en-IN')}
            icon={AlertTriangle}
            color="bg-orange-100 text-orange-600"
          />
        </div>

        {/* Date Filters */}
        <div className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              Start Date
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-gray-300 px-3">
              <CalendarDays size={17} className="text-gray-400" />
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={e => setStartDate(e.target.value)}
                className="py-2 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              End Date
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-gray-300 px-3">
              <CalendarDays size={17} className="text-gray-400" />
              <input
                type="date"
                value={endDate}
                min={startDate}
                max={getToday()}
                onChange={e => setEndDate(e.target.value)}
                className="py-2 text-sm outline-none"
              />
            </div>
          </div>

          <p className="text-xs text-gray-400">
            Sales and orders are calculated for the selected date range.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-5 flex flex-wrap gap-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id)}
              className={`rounded-lg px-5 py-2.5 text-sm font-medium ${
                activeReport === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-gray-500">
            Loading reports from database...
          </div>
        )}

        {!loading && (
          <>
            {/* Daily Sales */}
            {activeReport === 'sales' && (
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <h2 className="mb-1 text-lg font-semibold text-gray-800">
                  Daily Sales Report
                </h2>

                <p className="mb-5 text-sm text-gray-500">
                  Actual sales performance for the selected period.
                </p>

                {chartData.length === 0 ? (
                  <p className="py-16 text-center text-gray-500">
                    No completed sales found for this date range.
                  </p>
                ) : (
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <Tooltip
                          formatter={value => formatCurrency(value)}
                        />
                        <Bar
                          dataKey="sales"
                          name="Sales"
                          fill="#2563eb"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Total Orders</th>
                        <th className="px-5 py-3">Total Sales</th>
                      </tr>
                    </thead>

                    <tbody>
                      {salesData.map(item => (
                        <tr key={String(item.sale_date)} className="border-t">
                          <td className="px-5 py-3">
                            {formatDate(item.sale_date)}
                          </td>
                          <td className="px-5 py-3">
                            {item.total_orders}
                          </td>
                          <td className="px-5 py-3 font-semibold">
                            {formatCurrency(item.total_sales)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Product Profit */}
            {activeReport === 'profit' && (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b p-5">
                  <h2 className="text-lg font-semibold text-gray-800">
                    Product Profit Report
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Actual revenue, cost and profit from completed sales.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        {[
                          'Product',
                          'Units Sold',
                          'Revenue',
                          'Cost',
                          'Profit'
                        ].map(item => (
                          <th key={item} className="px-5 py-4 font-medium">
                            {item}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {profitData.map(item => (
                        <tr key={item.product_id} className="border-t border-gray-100">
                          <td className="px-5 py-4 font-medium text-gray-800">
                            {item.product_name}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {item.units_sold}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {formatCurrency(item.total_revenue)}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {formatCurrency(item.total_cost)}
                          </td>
                          <td className="px-5 py-4 font-semibold text-green-600">
                            {formatCurrency(item.total_profit)}
                          </td>
                        </tr>
                      ))}

                      {profitData.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-5 py-10 text-center text-gray-500">
                            No product profit data available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Low Stock */}
            {activeReport === 'stock' && (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b p-5">
                  <h2 className="text-lg font-semibold text-gray-800">
                    Low Stock Report
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Products that have reached or fallen below their reorder level.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        {[
                          'Product',
                          'SKU',
                          'Available Quantity',
                          'Reorder Level',
                          'Status'
                        ].map(item => (
                          <th key={item} className="px-5 py-4 font-medium">
                            {item}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {lowStockData.map(item => (
                        <tr key={item.id} className="border-t border-gray-100">
                          <td className="px-5 py-4 font-medium text-gray-800">
                            {item.name}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {item.sku}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {item.quantity}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {item.reorder_level}
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                              Low Stock
                            </span>
                          </td>
                        </tr>
                      ))}

                      {lowStockData.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-5 py-10 text-center text-gray-500">
                            No low-stock products found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}

export default Reports;
