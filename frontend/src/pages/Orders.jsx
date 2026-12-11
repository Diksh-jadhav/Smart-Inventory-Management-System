
import { useEffect, useMemo, useState } from 'react';
import {
  ShoppingCart, Search, Plus, X, Eye, Ban,
  Package, IndianRupee, ClipboardList, ChevronLeft, ChevronRight
} from 'lucide-react';
import API from '../services/authService';

function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [customerId, setCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([
    { productId: '', quantity: 1 }
  ]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState({});

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const limit = 50;

  const token = localStorage.getItem('token');

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // Fetch orders, customers and products
  const fetchData = async (page = 1) => {
    try {
      setLoading(true);
      setError('');

      const [ordersResponse, customersResponse, productsResponse] =
        await Promise.all([
          API.get(`/orders?page=${page}&limit=${limit}`, authConfig),
          API.get('/customers', authConfig),
          API.get('/products', authConfig),
        ]);

      const orderData = ordersResponse.data;

      setOrders(orderData.orders || []);
      setTotalOrders(Number(orderData.totalOrders || 0));
      setTotalPages(Number(orderData.totalPages || 1));
      setCurrentPage(Number(orderData.currentPage || page));

      setCustomers(customersResponse.data.customers || []);
      setProducts(productsResponse.data.products || []);

    } catch (err) {
      console.error('Fetch orders data error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to load orders, customers or products.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(1);
  }, []);

  // Normalize backend status
  const getStatus = (status) => {
    const value = (status || '').toLowerCase();

    if (value === 'completed') return 'Completed';
    if (value === 'pending') return 'Pending';
    if (value === 'cancelled') return 'Cancelled';

    return status || 'Unknown';
  };

  // Search and filter orders on the current page
  const filteredOrders = useMemo(() => {
    const query = search.toLowerCase().trim();

    return orders.filter((order) => {
      const matchesSearch =
        String(order.order_id).includes(query) ||
        (order.customer_name || '').toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'All' ||
        getStatus(order.status) === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const completedOrders = orders.filter(
    (order) => getStatus(order.status) === 'Completed'
  );

  const pendingOrders = orders.filter(
    (order) => getStatus(order.status) === 'Pending'
  );

  const totalRevenue = completedOrders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0
  );

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (date) => {
    if (!date) return 'Not available';
    return new Date(date).toLocaleDateString('en-IN');
  };

  const statusStyle = (status) => {
    const value = getStatus(status);

    if (value === 'Completed') {
      return 'bg-green-100 text-green-700';
    }

    if (value === 'Pending') {
      return 'bg-yellow-100 text-yellow-700';
    }

    return 'bg-red-100 text-red-700';
  };

  // Pagination handlers
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      fetchData(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      fetchData(currentPage + 1);
    }
  };

  // Add product row
  const addItem = () => {
    setOrderItems((previous) => [
      ...previous,
      { productId: '', quantity: 1 },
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

  const getProduct = (id) =>
    products.find((product) => product.id === Number(id));

  const calculateTotal = () =>
    orderItems.reduce((sum, item) => {
      const product = getProduct(item.productId);

      return sum +
        (product
          ? Number(product.selling_price) * Number(item.quantity || 0)
          : 0);
    }, 0);

  // Create order
  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!customerId) {
      setError('Please select a customer.');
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
      setError('Please select products and valid quantities.');
      return;
    }

    const productIds = orderItems.map(
      (item) => Number(item.productId)
    );

    if (new Set(productIds).size !== productIds.length) {
      setError('Please select each product only once.');
      return;
    }

    for (const item of orderItems) {
      const product = getProduct(item.productId);

      if (!product) {
        setError('Please select a valid product.');
        return;
      }

      if (Number(product.quantity) < Number(item.quantity)) {
        setError(
          `Insufficient stock for ${product.name}. Available: ${product.quantity}`
        );
        return;
      }
    }

    const payload = {
      customer_id: Number(customerId),
      items: orderItems.map((item) => ({
        product_id: Number(item.productId),
        quantity: Number(item.quantity),
      })),
    };

    try {
      setSaving(true);

      const response = await API.post(
        '/orders',
        payload,
        authConfig
      );

      alert(response.data.message || 'Order created successfully!');

      setShowModal(false);
      setCustomerId('');
      setCustomerSearch('');
      setOrderItems([{ productId: '', quantity: 1 }]);
      setProductSearch({});

      // Show the newest order on the first page
      await fetchData(1);

    } catch (err) {
      console.error('Create order error:', err);

      setError(
        err.response?.data?.message || 'Failed to create order.'
      );
    } finally {
      setSaving(false);
    }
  };

  // View order details
  const viewOrder = async (id) => {
    try {
      const response = await API.get(
        `/orders/${id}`,
        authConfig
      );

      setSelectedOrder(response.data.order);

    } catch (err) {
      console.error('View order error:', err);

      alert(
        err.response?.data?.message || 'Failed to fetch order details.'
      );
    }
  };

  // Cancel order and restore stock
  const cancelOrder = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this order? Product stock will be restored.'
    );

    if (!confirmed) return;

    try {
      const response = await API.patch(
        `/orders/${id}/cancel`,
        {},
        authConfig
      );

      alert(response.data.message || 'Order cancelled successfully!');

      setSelectedOrder(null);
      await fetchData(currentPage);

    } catch (err) {
      console.error('Cancel order error:', err);

      alert(
        err.response?.data?.message || 'Failed to cancel order.'
      );
    }
  };

  const filteredCustomers = customers.filter((customer) =>
    (customer.name || '')
      .toLowerCase()
      .includes(customerSearch.toLowerCase())
  ).slice(0, 30);

  const getFilteredProducts = (index) =>
    products.filter((product) =>
      (product.name || '')
        .toLowerCase()
        .includes((productSearch[index] || '').toLowerCase())
    ).slice(0, 30);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Orders
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage customer orders and track order status.
            </p>
          </div>

          <button
            onClick={() => {
              setError('');
              setShowModal(true);
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
          >
            <Plus size={19} />
            Create Order
          </button>
        </div>

        {/* Error */}
        {error && !showModal && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
            <button
              onClick={() => fetchData(currentPage)}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Total Orders"
            value={totalOrders.toLocaleString('en-IN')}
            icon={<ShoppingCart size={25} />}
            color="blue"
          />

          <SummaryCard
            title="Completed (This Page)"
            value={completedOrders.length.toLocaleString('en-IN')}
            icon={<ClipboardList size={25} />}
            color="green"
          />

          <SummaryCard
            title="Pending (This Page)"
            value={pendingOrders.length.toLocaleString('en-IN')}
            icon={<Package size={25} />}
            color="yellow"
          />

          <SummaryCard
            title="Completed Sales (This Page)"
            value={formatCurrency(totalRevenue)}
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
              placeholder="Search by order ID or customer..."
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* Orders Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-semibold text-slate-800">
              Order List
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {filteredOrders.length.toLocaleString('en-IN')} orders found on this page
            </p>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center text-slate-500">
              Loading orders...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-sm text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Order ID</th>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Items</th>
                    <th className="px-6 py-4 font-semibold">Total</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 text-center font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => (
                    <tr key={order.order_id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold text-blue-600">
                        #{order.order_id}
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-800">
                        {order.customer_name || 'Walk-in Customer'}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        View details
                      </td>

                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {formatCurrency(order.total_amount)}
                      </td>

                      <td className="px-6 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.status)}`}>
                          {getStatus(order.status)}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => viewOrder(order.order_id)}
                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            title="View order"
                          >
                            <Eye size={18} />
                          </button>

                          {getStatus(order.status) !== 'Cancelled' && (
                            <button
                              onClick={() => cancelOrder(order.order_id)}
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                              title="Cancel order"
                            >
                              <Ban size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                        No orders found on this page.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing {totalOrders === 0 ? 0 : (currentPage - 1) * limit + 1}
                {' - '}
                {Math.min(currentPage * limit, totalOrders)}
                {' of '}
                {totalOrders.toLocaleString('en-IN')} orders
              </p>

              <div className="flex items-center gap-3">
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <span className="text-sm font-medium text-slate-700">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Create Order Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-6 w-full max-w-2xl rounded-xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-800">
                  Create New Order
                </h2>

                <button
                  onClick={() => setShowModal(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateOrder} className="space-y-5 p-6">

                {/* Customer */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Select Customer
                  </label>

                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customer name..."
                    className="mb-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />

                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="">Choose a customer</option>

                    {filteredCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} (ID: {customer.id})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Products */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Order Products
                    </label>

                    <button
                      type="button"
                      onClick={addItem}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      + Add Product
                    </button>
                  </div>

                  <div className="space-y-4">
                    {orderItems.map((item, index) => {
                      const selectedProduct = getProduct(item.productId);

                      return (
                        <div key={index} className="rounded-lg border border-slate-200 p-3">
                          <input
                            type="text"
                            value={productSearch[index] || ''}
                            onChange={(e) =>
                              setProductSearch((previous) => ({
                                ...previous,
                                [index]: e.target.value,
                              }))
                            }
                            placeholder="Search product name..."
                            className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
                          />

                          <div className="grid grid-cols-12 gap-2">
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

                                {getFilteredProducts(index).map((product) => (
                                  <option key={product.id} value={product.id}>
                                    {product.name} - {formatCurrency(product.selling_price)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="col-span-3">
                              <input
                                type="number"
                                min="1"
                                max={selectedProduct?.quantity || undefined}
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(index, 'quantity', e.target.value)
                                }
                                required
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
                          </div>

                          {selectedProduct && (
                            <div className="mt-2 flex justify-between text-xs text-slate-500">
                              <span>
                                Available stock: {selectedProduct.quantity}
                              </span>
                              <span>
                                Subtotal: {formatCurrency(
                                  Number(selectedProduct.selling_price) *
                                  Number(item.quantity || 0)
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-sm text-blue-700">Estimated Order Total</p>
                  <p className="mt-1 text-2xl font-bold text-blue-800">
                    {formatCurrency(calculateTotal())}
                  </p>
                  <p className="mt-1 text-xs text-blue-600">
                    Final prices are calculated by the backend using database prices.
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-red-600">{error}</p>
                )}

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {saving ? 'Creating...' : 'Create Order'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* View Order Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-6 w-full max-w-lg rounded-xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    Order #{selectedOrder.order_id}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {selectedOrder.customer_name || 'Walk-in Customer'}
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
                    {formatDate(selectedOrder.created_at)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Status</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(selectedOrder.status)}`}>
                    {getStatus(selectedOrder.status)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <h3 className="mb-3 font-semibold text-slate-800">
                    Products
                  </h3>

                  {(selectedOrder.items || []).map((item) => (
                    <div
                      key={item.order_item_id}
                      className="mb-3 flex justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-800">
                          {item.product_name}
                        </p>

                        <p className="text-slate-500">
                          {item.quantity} × {formatCurrency(item.unit_price)}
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

                {getStatus(selectedOrder.status) !== 'Cancelled' && (
                  <button
                    onClick={() => cancelOrder(selectedOrder.order_id)}
                    className="w-full rounded-lg bg-red-50 py-3 font-medium text-red-600 hover:bg-red-100"
                  >
                    Cancel This Order
                  </button>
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
    purple: 'bg-purple-100 text-purple-600',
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

export default Orders;
