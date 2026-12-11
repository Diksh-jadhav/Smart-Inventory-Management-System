
import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList, Search, Plus, X, Eye,
  CheckCircle, Ban, Package, IndianRupee,
  ChevronLeft, ChevronRight, Loader2
} from 'lucide-react';
import API from '../services/authService';

const PAGE_SIZE = 50;

function PurchaseOrders() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [supplier, setSupplier] = useState('');
  const [orderItems, setOrderItems] = useState([
    { productId: '', quantity: 1 }
  ]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [page, setPage] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const token = localStorage.getItem('token');

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  // Fetch purchase orders
  const fetchPurchaseOrders = async (pageNumber = page) => {
    try {
      setLoading(true);

      const response = await API.get(
        `/purchase-orders?page=${pageNumber}&limit=${PAGE_SIZE}`,
        authConfig
      );

      const data = response.data;

      setPurchaseOrders(data.purchase_orders || []);
      setTotalOrders(Number(data.totalOrders || 0));
      setTotalPages(Number(data.totalPages || 0));
      setPage(Number(data.currentPage || pageNumber));

    } catch (err) {
      console.error('Fetch purchase orders error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to fetch purchase orders.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch suppliers and products
  const fetchFormData = async () => {
    try {
      const [supplierResponse, productResponse] = await Promise.all([
        API.get('/suppliers', authConfig),
        API.get('/products', authConfig)
      ]);

      setSuppliers(supplierResponse.data.suppliers || []);
      setProducts(productResponse.data.products || []);

    } catch (err) {
      console.error('Fetch supplier/product error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to load suppliers and products.'
      );
    }
  };

  useEffect(() => {
    fetchPurchaseOrders(1);
    fetchFormData();
  }, []);

  // Search and status filter on current page
  const filteredOrders = useMemo(() => {
    return purchaseOrders.filter((order) => {
      const query = search.toLowerCase();

      const supplierName = order.supplier_name || '';

      const matchesSearch =
        String(order.id).includes(query) ||
        supplierName.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'All' ||
        order.status === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [purchaseOrders, search, statusFilter]);

  const pendingCount = purchaseOrders.filter(
    (order) => order.status === 'pending'
  ).length;

  const receivedCount = purchaseOrders.filter(
    (order) => order.status === 'received'
  ).length;

  const totalValue = purchaseOrders
    .filter((order) => order.status !== 'cancelled')
    .reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    );

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })}`;

  const calculateTotal = () =>
    orderItems.reduce((sum, item) => {
      const product = products.find(
        (p) => p.id === Number(item.productId)
      );

      return sum +
        (product
          ? Number(product.cost_price || 0) * Number(item.quantity || 0)
          : 0);
    }, 0);

  const addItem = () => {
    setOrderItems((previous) => [
      ...previous,
      { productId: '', quantity: 1 }
    ]);
  };

  const updateItem = (index, field, value) => {
    setOrderItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const removeItem = (index) => {
    setOrderItems((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const resetForm = () => {
    setSupplier('');
    setOrderItems([{ productId: '', quantity: 1 }]);
    setError('');
  };

  // Create purchase order
  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!supplier) {
      setError('Please select a supplier.');
      return;
    }

    if (
      orderItems.length === 0 ||
      orderItems.some(
        (item) =>
          !item.productId ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) < 1
      )
    ) {
      setError('Please select products and enter valid quantities.');
      return;
    }

    const productIds = orderItems.map((item) => Number(item.productId));

    if (new Set(productIds).size !== productIds.length) {
      setError('Please select each product only once.');
      return;
    }

    const items = orderItems.map((item) => {
      const product = products.find(
        (p) => p.id === Number(item.productId)
      );

      return {
        product_id: Number(item.productId),
        quantity: Number(item.quantity),
        unit_cost: Number(product.cost_price)
      };
    });

    try {
      setSubmitting(true);

      await API.post(
        '/purchase-orders',
        {
          supplier_id: Number(supplier),
          items
        },
        authConfig
      );

      setShowModal(false);
      resetForm();
      setSearch('');
      setStatusFilter('All');

      await fetchPurchaseOrders(1);

    } catch (err) {
      console.error('Create purchase order error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to create purchase order.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // View purchase order details
  const viewOrder = async (id) => {
    try {
      setError('');

      const response = await API.get(
        `/purchase-orders/${id}`,
        authConfig
      );

      const order = response.data.purchase_order;
      const items = response.data.items || [];

      setSelectedOrder({
        ...order,
        supplier: order.supplier_name,
        date: order.created_at,
        total: Number(order.total_amount),
        items: items.map((item) => ({
          ...item,
          product: item.product_name,
          price: Number(item.unit_cost),
          quantity: Number(item.quantity),
          subtotal: Number(item.subtotal)
        }))
      });

    } catch (err) {
      console.error('View purchase order error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to load purchase order details.'
      );
    }
  };

  // Receive purchase order
  const receiveOrder = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to mark this purchase order as received? Product stock will increase.'
    );

    if (!confirmed) return;

    try {
      setError('');

      await API.patch(
        `/purchase-orders/${id}/receive`,
        {},
        authConfig
      );

      setSelectedOrder(null);
      await fetchPurchaseOrders(page);

    } catch (err) {
      console.error('Receive purchase order error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to receive purchase order.'
      );
    }
  };

  // Cancel purchase order
  const cancelOrder = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this purchase order?'
    );

    if (!confirmed) return;

    try {
      setError('');

      await API.patch(
        `/purchase-orders/${id}/cancel`,
        {},
        authConfig
      );

      setSelectedOrder(null);
      await fetchPurchaseOrders(page);

    } catch (err) {
      console.error('Cancel purchase order error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to cancel purchase order.'
      );
    }
  };

  const changePage = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    fetchPurchaseOrders(newPage);
  };

  const statusStyle = (status) => {
    if (status === 'received') {
      return 'bg-green-100 text-green-700';
    }

    if (status === 'pending') {
      return 'bg-yellow-100 text-yellow-700';
    }

    return 'bg-red-100 text-red-700';
  };

  const statusLabel = (status) =>
    status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Purchase Orders
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage supplier orders and incoming stock.
            </p>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
          >
            <Plus size={19} />
            Create Purchase Order
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              className="ml-3 font-bold"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Total Orders"
            value={totalOrders}
            icon={<ClipboardList size={25} />}
            color="blue"
          />

          <SummaryCard
            title="Pending Orders (This Page)"
            value={pendingCount}
            icon={<Package size={25} />}
            color="yellow"
          />

          <SummaryCard
            title="Received Orders (This Page)"
            value={receivedCount}
            icon={<CheckCircle size={25} />}
            color="green"
          />

          <SummaryCard
            title="Purchase Value (This Page)"
            value={formatCurrency(totalValue)}
            icon={<IndianRupee size={25} />}
            color="purple"
          />
        </div>

        {/* Search and Filter */}
        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by PO ID or supplier on this page..."
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Received">Received</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* Purchase Orders Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-semibold text-slate-800">
              Purchase Order List
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredOrders.length} shown on this page
              {' '}| {totalOrders} total purchase orders
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">PO ID</th>
                  <th className="px-6 py-4 font-semibold">Supplier</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Items</th>
                  <th className="px-6 py-4 font-semibold">Total Amount</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-center font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                      <Loader2 className="mx-auto mb-2 animate-spin" size={25} />
                      Loading purchase orders...
                    </td>
                  </tr>
                ) : filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-semibold text-blue-600">
                      #PO-{order.id}
                    </td>

                    <td className="px-6 py-4 font-medium text-slate-800">
                      {order.supplier_name || 'Unknown Supplier'}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(order.created_at).toLocaleDateString('en-IN')}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      View details
                    </td>

                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {formatCurrency(order.total_amount)}
                    </td>

                    <td className="px-6 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => viewOrder(order.id)}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                          title="View purchase order"
                        >
                          <Eye size={18} />
                        </button>

                        {order.status === 'pending' && (
                          <button
                            onClick={() => cancelOrder(order.id)}
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                            title="Cancel purchase order"
                          >
                            <Ban size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                      No purchase orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing {totalOrders === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
              {' '}-{' '}
              {Math.min(page * PAGE_SIZE, totalOrders)}
              {' '}of {totalOrders} purchase orders
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => changePage(page - 1)}
                disabled={page <= 1 || loading}
                className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <span className="text-sm font-medium text-slate-700">
                Page {totalPages === 0 ? 0 : page} of {totalPages}
              </span>

              <button
                onClick={() => changePage(page + 1)}
                disabled={page >= totalPages || loading}
                className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>

        {/* Create Purchase Order Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-6 w-full max-w-2xl rounded-xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-800">
                  Create Purchase Order
                </h2>

                <button
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateOrder} className="space-y-5 p-6">

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Select Supplier
                  </label>

                  <select
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="">Choose a supplier</option>
                    {suppliers.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Products
                    </label>

                    <button
                      type="button"
                      onClick={addItem}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      + Add Product
                    </button>
                  </div>

                  <div className="space-y-3">
                    {orderItems.map((item, index) => {
                      const selectedProduct = products.find(
                        (p) => p.id === Number(item.productId)
                      );

                      return (
                        <div key={index} className="grid grid-cols-12 gap-2">
                          <div className="col-span-7">
                            <select
                              value={item.productId}
                              onChange={(e) =>
                                updateItem(index, 'productId', e.target.value)
                              }
                              required
                              className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            >
                              <option value="">Select product</option>
                              {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name} - Cost: {formatCurrency(product.cost_price)}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="col-span-3">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              required
                              value={item.quantity}
                              onChange={(e) =>
                                updateItem(index, 'quantity', e.target.value)
                              }
                              className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                          </div>

                          <div className="col-span-2 flex items-center justify-center">
                            <button
                              type="button"
                              disabled={orderItems.length === 1}
                              onClick={() => removeItem(index)}
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-30"
                            >
                              <X size={19} />
                            </button>
                          </div>

                          {selectedProduct && (
                            <p className="col-span-12 text-xs text-slate-500">
                              Subtotal: {formatCurrency(
                                Number(selectedProduct.cost_price) *
                                Number(item.quantity || 0)
                              )}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-sm text-blue-700">
                    Purchase Order Total
                  </p>
                  <p className="mt-1 text-2xl font-bold text-blue-800">
                    {formatCurrency(calculateTotal())}
                  </p>
                  <p className="mt-1 text-xs text-blue-600">
                    Calculated using product cost prices.
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-red-600">{error}</p>
                )}

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting || suppliers.length === 0 || products.length === 0}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? 'Creating...' : 'Create Purchase Order'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

        {/* View Purchase Order Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-6 w-full max-w-lg rounded-xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    Purchase Order #PO-{selectedOrder.id}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedOrder.supplier}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Order Date</span>
                  <span className="font-medium text-slate-800">
                    {new Date(selectedOrder.created_at).toLocaleDateString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Status</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(selectedOrder.status)}`}>
                    {statusLabel(selectedOrder.status)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <h3 className="mb-3 font-semibold text-slate-800">
                    Products
                  </h3>

                  {selectedOrder.items.map((item, index) => (
                    <div key={item.id || index} className="mb-3 flex justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-800">
                          {item.product}
                        </p>
                        <p className="text-slate-500">
                          {item.quantity} × {formatCurrency(item.price)}
                        </p>
                      </div>

                      <p className="font-semibold text-slate-800">
                        {formatCurrency(item.subtotal)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(selectedOrder.total_amount)}</span>
                </div>

                {selectedOrder.status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => cancelOrder(selectedOrder.id)}
                      className="flex-1 rounded-lg bg-red-50 py-3 font-medium text-red-600 hover:bg-red-100"
                    >
                      Cancel Order
                    </button>

                    <button
                      onClick={() => receiveOrder(selectedOrder.id)}
                      className="flex-1 rounded-lg bg-green-600 py-3 font-medium text-white hover:bg-green-700"
                    >
                      Mark as Received
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  const styles = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    purple: 'bg-purple-100 text-purple-600'
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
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

export default PurchaseOrders;
