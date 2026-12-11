
import { useEffect, useMemo, useState } from 'react';
import {
  CreditCard, Search, Plus, X, IndianRupee,
  CheckCircle, Clock, Wallet
} from 'lucide-react';
import API from '../services/authService';

const emptyForm = {
  orderId: '',
  customer: '',
  amount: '',
  method: '',
};

const PAGE_SIZE = 50;

function Payments() {
  const [payments, setPayments] = useState([]);
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPayments, setTotalPayments] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const token = localStorage.getItem('token');

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // Fetch payments with pagination
  const fetchPayments = async (pageNumber = page) => {
    try {
      const response = await API.get(
        `/payments?page=${pageNumber}&limit=${PAGE_SIZE}`,
        authConfig
      );

      setPayments(response.data.payments || []);
      setTotalPayments(response.data.totalPayments || 0);
      setTotalPages(response.data.totalPages || 0);
      setPage(response.data.currentPage || pageNumber);

    } catch (err) {
      console.error('Fetch payments error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to fetch payments.'
      );
    }
  };

  // Fetch orders for payment selection
  const fetchOrders = async () => {
    try {
      const response = await API.get(
        '/orders?page=1&limit=100',
        authConfig
      );

      setOrders(response.data.orders || []);

    } catch (err) {
      console.error('Fetch orders error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to fetch orders.'
      );
    }
  };

  // Initial data loading
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      await Promise.all([
        fetchPayments(1),
        fetchOrders(),
      ]);

      setLoading(false);
    };

    loadData();
  }, []);

  // Search and filter current page
  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const query = search.toLowerCase();

      const paymentId = payment.id ?? payment.payment_id;
      const orderId = payment.order_id;
      const customer = payment.customer || 'Walk-in Customer';

      const matchesSearch =
        String(paymentId).includes(query) ||
        String(orderId).includes(query) ||
        customer.toLowerCase().includes(query);

      const method = String(
        payment.payment_method || ''
      ).toLowerCase();

      const status = String(
        payment.payment_status || ''
      ).toLowerCase();

      const matchesMethod =
        methodFilter === 'All' ||
        method === methodFilter.toLowerCase();

      const matchesStatus =
        statusFilter === 'All' ||
        status === statusFilter.toLowerCase();

      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [payments, search, methodFilter, statusFilter]);

  // Summary calculations
  const completedPayments = payments.filter(
    (payment) =>
      String(payment.payment_status).toLowerCase() === 'completed'
  );

  const pendingPayments = payments.filter(
    (payment) =>
      String(payment.payment_status).toLowerCase() === 'pending'
  );

  const totalCollected = completedPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const pendingAmount = pendingPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (date) => {
    if (!date) return '-';

    return new Date(date).toLocaleDateString('en-IN');
  };

  const formatMethod = (method) => {
    const methods = {
      upi: 'UPI',
      card: 'Card',
      cash: 'Cash',
      bank_transfer: 'Bank Transfer',
    };

    return methods[String(method).toLowerCase()] || method || '-';
  };

  const formatStatus = (status) => {
    if (!status) return 'Unknown';

    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // Handle order selection
  const handleOrderChange = async (orderId) => {
    setError('');

    setForm({
      ...emptyForm,
      orderId,
    });

    if (!orderId) return;

    const order = orders.find(
      (item) => Number(item.id) === Number(orderId)
    );

    if (!order) return;

    const customerName =
      order.customer_name ||
      order.customer ||
      order.name ||
      'Walk-in Customer';

    setForm((previous) => ({
      ...previous,
      orderId,
      customer: customerName,
    }));

    try {
      const response = await API.get(
        `/payments/summary/${orderId}`,
        authConfig
      );

      const summary = response.data.summary;

      setForm((previous) => ({
        ...previous,
        orderId,
        customer: customerName,
        amount: summary.remaining_amount > 0
          ? String(summary.remaining_amount)
          : '',
      }));

      if (summary.remaining_amount <= 0) {
        setError('This order has already been fully paid.');
      }

    } catch (err) {
      console.error('Payment summary error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to fetch remaining order balance.'
      );
    }
  };

  // Add payment
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!form.orderId || !form.method || !form.amount) {
      setError('Please fill in all fields.');
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid payment amount.');
      return;
    }

    try {
      setSaving(true);

      await API.post(
        '/payments',
        {
          order_id: Number(form.orderId),
          amount,
          payment_method: form.method,
        },
        authConfig
      );

      // Refresh first page after adding payment
      await fetchPayments(1);

      setSuccess('Payment recorded successfully!');
      setShowModal(false);
      setForm(emptyForm);

    } catch (err) {
      console.error('Add payment error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to add payment.'
      );

    } finally {
      setSaving(false);
    }
  };

  // Pagination navigation
  const handlePageChange = async (newPage) => {
    if (
      newPage < 1 ||
      newPage > totalPages ||
      newPage === page
    ) {
      return;
    }

    setError('');
    setLoading(true);

    await fetchPayments(newPage);

    setLoading(false);
  };

  const statusStyle = (status) => {
    return String(status).toLowerCase() === 'completed'
      ? 'bg-green-100 text-green-700'
      : 'bg-yellow-100 text-yellow-700';
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-medium text-slate-600">
          Loading payments...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Payments
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Track and manage customer payments.
            </p>
          </div>

          <button
            onClick={() => {
              setError('');
              setSuccess('');
              setForm(emptyForm);
              setShowModal(true);
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
          >
            <Plus size={19} />
            Add Payment
          </button>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-5 rounded-lg bg-green-100 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && !showModal && (
          <div className="mb-5 rounded-lg bg-red-100 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <SummaryCard
            title="Total Payments"
            value={totalPayments}
            icon={<CreditCard size={25} />}
            color="blue"
          />

          <SummaryCard
            title="Total Collected (This Page)"
            value={formatCurrency(totalCollected)}
            icon={<IndianRupee size={25} />}
            color="green"
          />

          <SummaryCard
            title="Completed (This Page)"
            value={completedPayments.length}
            icon={<CheckCircle size={25} />}
            color="purple"
          />

          <SummaryCard
            title="Pending Amount (This Page)"
            value={formatCurrency(pendingAmount)}
            icon={<Clock size={25} />}
            color="yellow"
          />

        </div>

        {/* Search and Filters */}
        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row">

          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder="Search by payment ID, order ID or customer..."
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="All">All Methods</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank Transfer</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>

        </div>

        {/* Payments Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-semibold text-slate-800">
              Payment History
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {filteredPayments.length} payments shown on this page
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">

              <thead className="bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Payment ID</th>
                  <th className="px-6 py-4 font-semibold">Order ID</th>
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Method</th>
                  <th className="px-6 py-4 font-semibold">Amount</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredPayments.map((payment) => (
                  <tr
                    key={payment.id ?? payment.payment_id}
                    className="hover:bg-slate-50"
                  >

                    <td className="px-6 py-4 font-semibold text-blue-600">
                      #{payment.id ?? payment.payment_id}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      #{payment.order_id}
                    </td>

                    <td className="px-6 py-4 font-medium text-slate-800">
                      {payment.customer || 'Walk-in Customer'}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDate(payment.paid_at)}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-2">
                        <Wallet size={16} />
                        {formatMethod(payment.payment_method)}
                      </span>
                    </td>

                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(payment.payment_status)}`}
                      >
                        {formatStatus(payment.payment_status)}
                      </span>
                    </td>

                  </tr>
                ))}

                {filteredPayments.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      No payments found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-sm text-slate-500">
              Showing{' '}
              {totalPayments === 0
                ? 0
                : (page - 1) * PAGE_SIZE + 1}
              {' - '}
              {Math.min(page * PAGE_SIZE, totalPayments)}
              {' of '}
              {totalPayments} payments
            </p>

            <div className="flex items-center gap-3">

              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm font-medium text-slate-600">
                Page {page} of {Math.max(totalPages, 1)}
              </span>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>

            </div>
          </div>

        </div>

        {/* Add Payment Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

            <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-200 p-6">

                <h2 className="text-xl font-bold text-slate-800">
                  Add New Payment
                </h2>

                <button
                  onClick={() => {
                    setShowModal(false);
                    setError('');
                  }}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>

              </div>

              <form onSubmit={handleSubmit} className="space-y-4 p-6">

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Select Order
                  </label>

                  <select
                    value={form.orderId}
                    onChange={(e) => handleOrderChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="">Choose an order</option>

                    {orders
                      .filter(
                        (order) => order.status !== 'cancelled'
                      )
                      .map((order) => (
                        <option key={order.id} value={order.id}>
                          Order #{order.id} - {
                            order.customer_name ||
                            order.customer ||
                            `Order ${order.id}`
                          }
                        </option>
                      ))}

                  </select>
                </div>

                {form.customer && (
                  <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                    Customer: <strong>{form.customer}</strong>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Payment Amount (₹)
                  </label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        amount: e.target.value,
                      })
                    }
                    placeholder="Enter payment amount"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Payment Method
                  </label>

                  <select
                    value={form.method}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        method: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="">Select payment method</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>

                {error && (
                  <p className="text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-3 pt-2">

                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setError('');
                    }}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      !form.amount ||
                      !form.method ||
                      !form.orderId
                    }
                    className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Payment'}
                  </button>

                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// Summary Card Component
function SummaryCard({ title, value, icon, color }) {
  const styles = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    yellow: 'bg-yellow-100 text-yellow-600',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="flex items-center justify-between gap-3">

        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {value}
          </h2>
        </div>

        <div className={`rounded-xl p-3 ${styles[color]}`}>
          {icon}
        </div>

      </div>
    </div>
  );
}

export default Payments;
