
import { useEffect, useMemo, useState } from 'react';
import {
  Truck, Search, Plus, Pencil, Trash2, X,
  Mail, Phone, MapPin, User
} from 'lucide-react';
import API from '../services/authService';

const emptyForm = {
  name: '',
  contact_person: '',
  email: '',
  phone: '',
  address: '',
};

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch suppliers from backend
  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const response = await API.get('/suppliers', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setSuppliers(response.data.suppliers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch suppliers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const filteredSuppliers = useMemo(() => {
    const query = search.toLowerCase();

    return suppliers.filter((supplier) =>
      (supplier.name || '').toLowerCase().includes(query) ||
      (supplier.contact_person || '').toLowerCase().includes(query) ||
      (supplier.email || '').toLowerCase().includes(query) ||
      (supplier.phone || '').includes(query) ||
      (supplier.address || '').toLowerCase().includes(query)
    );
  }, [suppliers, search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (supplier) => {
    setEditingId(supplier.id);
    setForm({
      name: supplier.name || '',
      contact_person: supplier.contact_person || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Supplier name is required.');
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

    try {
      const token = localStorage.getItem('token');

      const supplierData = {
        name: form.name.trim(),
        contact_person: form.contact_person.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
      };

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };

      if (editingId) {
        await API.put(
          `/suppliers/${editingId}`,
          supplierData,
          config
        );
      } else {
        await API.post('/suppliers', supplierData, config);
      }

      setIsModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await fetchSuppliers();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save supplier.');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this supplier?'
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');

      await API.delete(`/suppliers/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      await fetchSuppliers();
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to delete supplier.');
    }
  };

  const puneCount = suppliers.filter((supplier) =>
    (supplier.address || '').toLowerCase().includes('pune')
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Suppliers</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your supplier information.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={19} />
            Add Supplier
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Suppliers</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                  {suppliers.length}
                </h2>
              </div>
              <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                <Truck size={26} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Suppliers in Pune</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                  {puneCount}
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
              placeholder="Search by name, contact person, email, phone or address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Suppliers Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-semibold text-slate-800">
              Supplier List
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredSuppliers.length} suppliers found
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Supplier</th>
                  <th className="px-6 py-4 font-semibold">Contact Person</th>
                  <th className="px-6 py-4 font-semibold">Email</th>
                  <th className="px-6 py-4 font-semibold">Phone</th>
                  <th className="px-6 py-4 font-semibold">Address</th>
                  <th className="px-6 py-4 text-center font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                      Loading suppliers...
                    </td>
                  </tr>
                ) : filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                          {(supplier.name || 'S').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-800">
                          {supplier.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-2">
                        <User size={15} />
                        {supplier.contact_person || 'Not provided'}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-2">
                        <Mail size={15} />
                        {supplier.email || 'Not provided'}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-2">
                        <Phone size={15} />
                        {supplier.phone || 'Not provided'}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {supplier.address || 'Not provided'}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openEditModal(supplier)}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                          title="Edit supplier"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          onClick={() => handleDelete(supplier.id)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          title="Delete supplier"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && filteredSuppliers.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                      No suppliers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-800">
                  {editingId ? 'Edit Supplier' : 'Add New Supplier'}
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
                    Supplier Name *
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter supplier name"
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Contact Person
                  </label>
                  <input
                    name="contact_person"
                    value={form.contact_person}
                    onChange={handleChange}
                    placeholder="Enter contact person's name"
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
                    placeholder="Enter supplier address"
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
                    className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
                  >
                    {editingId ? 'Update Supplier' : 'Save Supplier'}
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

export default Suppliers;
