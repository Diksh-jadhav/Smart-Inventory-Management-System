
import { useEffect, useState } from 'react';
import {
  Search, ArrowDownCircle, ArrowUpCircle,
  History, TrendingUp, TrendingDown
} from 'lucide-react';
import API from '../services/authService';

const PAGE_SIZE = 50;

function StatCard({ title, value, icon: Icon, color }) {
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

function StockMovements() {
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [totalMovements, setTotalMovements] = useState(0);
  const [totalIn, setTotalIn] = useState(0);
  const [totalOut, setTotalOut] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMovements();
  }, [page, search, filter]);

  const fetchMovements = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');

      const response = await API.get(
        `/stock-movements?page=${page}&limit=${PAGE_SIZE}&search=${encodeURIComponent(search)}&filter=${filter}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = response.data;

      setMovements(data.movements || []);
      setTotalMovements(data.totalMovements || 0);
      setTotalIn(data.totalIn || 0);
      setTotalOut(data.totalOut || 0);
      setTotalPages(data.totalPages || 0);

    } catch (err) {
      console.error('Stock movements error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to load stock movements.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilter = (value) => {
    setFilter(value);
    setPage(1);
  };

  const formatDate = (date) => {
    if (!date) return '-';

    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Stock Movement History
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track every stock addition and reduction in your inventory.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Movements"
            value={totalMovements}
            icon={History}
            color="bg-blue-100 text-blue-600"
          />

          <StatCard
            title="Stock Added"
            value={`+${totalIn} units`}
            icon={TrendingUp}
            color="bg-green-100 text-green-600"
          />

          <StatCard
            title="Stock Reduced"
            value={`-${totalOut} units`}
            icon={TrendingDown}
            color="bg-red-100 text-red-600"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">

          <div className="flex flex-col gap-4 border-b p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                All Stock Movements
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Complete history of inventory changes
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex items-center gap-2 rounded-lg border border-gray-300 px-3">
                <Search size={17} className="text-gray-400" />

                <input
                  type="text"
                  placeholder="Search product or SKU..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full py-2 text-sm outline-none sm:w-56"
                />
              </div>

              <select
                value={filter}
                onChange={(e) => handleFilter(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none"
              >
                <option value="all">All Movements</option>
                <option value="in">Stock Added</option>
                <option value="out">Stock Reduced</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">Movement</th>
                  <th className="px-5 py-4 font-medium">Reason</th>
                  <th className="px-5 py-4 font-medium">Updated By</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-10 text-center text-gray-500">
                      Loading stock movements...
                    </td>
                  </tr>
                ) : movements.length > 0 ? (
                  movements.map((item) => (
                    <tr key={item.id} className="border-t border-gray-100">

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {item.product}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {item.sku}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {item.change > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                            <ArrowUpCircle size={14} />
                            +{item.change} units
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                            <ArrowDownCircle size={14} />
                            {item.change} units
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {item.reason}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {item.user}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {formatDate(item.date)}
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-5 py-10 text-center text-gray-500">
                      No stock movements found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Showing {movements.length} records on this page
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1 || loading}
                className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-gray-600">
                Page {page} of {Math.max(totalPages, 1)}
              </span>

              <button
                onClick={() => setPage((prev) => prev + 1)}
                disabled={page >= totalPages || loading}
                className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default StockMovements;
