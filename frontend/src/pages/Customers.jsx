
import { useCallback, useEffect, useState } from 'react';
import {
  Users, Search, Plus, Pencil, Trash2, X,
  Mail, Phone, MapPin, ChevronLeft, ChevronRight
} from 'lucide-react';
import API from '../services/authService';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
};

const PAGE_SIZE = 50;

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem('token');

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // Fetch customers with pagination and server-side search
  const fetchCustomers = useCallback(async (page, searchTerm) => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/customers', {
        ...authConfig,
        params: {
          page,
          limit: PAGE_SIZE,
          search: searchTerm,
        },
      });

      setCustomers(response.data.customers || []);
      setTotalCustomers(response.data.totalCustomers || 0);
      setTotalPages(response.data.totalPages || 0);

      return response.data.customers || [];

    } catch (err) {
      console.error('Fetch customers error:', err);

      setError(
        err.response?.data?.message || 'Failed to fetch customers.'
      );

      return [];

    } finally {
      setLoading(false);
    }
  }, [token]);

  // Fetch whenever page or search changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers(currentPage, search);
    }, 300);

    return () => clearTimeout(timer);
  }, [currentPage, search, fetchCustomers]);

  // Count Pune customers on the current page
  const puneCustomers = customers.filter((customer) =>
    (customer.address || '').toLowerCase().includes('pune')
  ).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingId(customer.id);

    setForm({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
    });

    setError('');
    setIsModalOpen(true);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Add or update customer
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Please enter customer name.');
      return;
    }

    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (form.phone.trim() && !/^\d{10}$/.test(form.phone)) {
      setError('Phone number must contain exactly 10 digits.');
      return;
    }

    const customerData = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    try {
      setSaving(true);

      if (editingId) {
        await API.put(
          `/customers/${editingId}`,
          customerData,
          authConfig
        );

        alert('Customer updated successfully!');

        await fetchCustomers(currentPage, search);

      } else {
        await API.post(
          '/customers',
          customerData,
          authConfig
        );

        alert('Customer added successfully!');

        setSearch('');
        setCurrentPage(1);

        await fetchCustomers(1, '');
      }

      setIsModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);

    } catch (err) {
      console.error('Save customer error:', err);

      setError(
        err.response?.data?.message || 'Failed to save customer.'
      );

    } finally {
      setSaving(false);
    }
  };

  // Delete customer
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this customer?'
    );

    if (!confirmed) return;

    try {
      await API.delete(`/customers/${id}`, authConfig);

      alert('Customer deleted successfully!');

      const updatedCustomers = await fetchCustomers(
        currentPage,
        search
      );

      // If the last customer on a page was deleted,
      // move to the previous page.
      if (updatedCustomers.length === 0 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      }

    } catch (err) {
      console.error('Delete customer error:', err);

      alert(
        err.response?.data?.message || 'Failed to delete customer.'
      );
    }
  };

  // Search customers
  const handleSearch = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Customers
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your customer information.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={19} />
            Add Customer
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2">

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total Customers
                </p>
                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                  {totalCustomers.toLocaleString('en-IN')}
                </h2>
              </div>

              <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                <Users size={26} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Pune Customers (Current Page)
                </p>
                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                  {puneCustomers.toLocaleString('en-IN')}
                </h2>
              </div>

              <div className="rounded-xl bg-green-100 p-3 text-green-600">
                <MapPin size={26} />
              </div>
            </div>
          </div>

        </div>

        {/* Search */}
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative max-w-md">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={search}
              onChange={handleSearch}
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}

            <button
              onClick={() => fetchCustomers(currentPage, search)}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Customer Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-semibold text-slate-800">
              Customer List
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {totalCustomers.toLocaleString('en-IN')} customers found
            </p>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center text-slate-500">
              Loading customers...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">

                <thead className="bg-slate-50 text-sm text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Email</th>
                    <th className="px-6 py-4 font-semibold">Phone</th>
                    <th className="px-6 py-4 font-semibold">Address</th>
                    <th className="px-6 py-4 text-center font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50">

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                            {(customer.name || '?').charAt(0).toUpperCase()}
                          </div>

                          <span className="font-medium text-slate-800">
                            {customer.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        <span className="flex items-center gap-2">
                          <Mail size={15} />
                          {customer.email || 'Not provided'}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        <span className="flex items-center gap-2">
                          <Phone size={15} />
                          {customer.phone || 'Not provided'}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {customer.address || 'Not provided'}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">

                          <button
                            onClick={() => openEditModal(customer)}
                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            title="Edit customer"
                          >
                            <Pencil size={18} />
                          </button>

                          <button
                            onClick={() => handleDelete(customer.id)}
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                            title="Delete customer"
                          >
                            <Trash2 size={18} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))}

                  {customers.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-6 py-12 text-center text-slate-500"
                      >
                        No customers found.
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
                Showing{' '}
                {totalCustomers === 0
                  ? 0
                  : (currentPage - 1) * PAGE_SIZE + 1}
                {' '}to{' '}
                {Math.min(currentPage * PAGE_SIZE, totalCustomers)}
                {' '}of {totalCustomers.toLocaleString('en-IN')} customers
              </p>

              <div className="flex items-center gap-3">

                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage <= 1 || loading}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <span className="text-sm font-medium text-slate-700">
                  Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
                </span>

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages || loading}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={17} />
                </button>

              </div>
            </div>
          )}

        </div>

        {/* Add / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-800">
                  {editingId ? 'Edit Customer' : 'Add New Customer'}
                </h2>

                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 p-6">

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Customer Name *
                  </label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="Enter customer name"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Email Address
                  </label>

                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@gmail.com"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Phone Number
                  </label>

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="10-digit phone number"
                    maxLength={10}
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Address
                  </label>

                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter customer address"
                    rows={3}
                    className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-600">{error}</p>
                )}

                <div className="flex justify-end gap-3 pt-2">

                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {saving
                      ? 'Saving...'
                      : editingId
                        ? 'Update Customer'
                        : 'Save Customer'}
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

export default Customers;
