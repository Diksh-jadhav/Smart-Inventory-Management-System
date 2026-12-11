
import { useEffect, useMemo, useState } from 'react';
import {
  Package,
  Search,
  Plus,
  Edit,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import API from '../services/authService';

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const emptyForm = {
    name: '',
    sku: '',
    category_id: '',
    supplier_id: '',
    cost_price: '',
    selling_price: '',
    quantity: '',
    reorder_level: '10'
  };

  const [form, setForm] = useState(emptyForm);

  const token = localStorage.getItem('token');

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  // Fetch products, categories and suppliers
  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      const [productResponse, categoryResponse, supplierResponse] =
        await Promise.all([
          API.get('/products', authConfig),
          API.get('/categories', authConfig),
          API.get('/suppliers', authConfig)
        ]);

      setProducts(productResponse.data.products || []);
      setCategories(categoryResponse.data.categories || []);
      setSuppliers(supplierResponse.data.suppliers || []);

    } catch (err) {
      console.error('Fetch products error:', err);
      setError(err.response?.data?.message || 'Failed to fetch products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Lookup category and supplier names
  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map(c => [c.id, c.name])),
    [categories]
  );

  const supplierMap = useMemo(
    () => Object.fromEntries(suppliers.map(s => [s.id, s.name])),
    [suppliers]
  );

  // Search products
  const filteredProducts = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return products;

    return products.filter(product => {
      const categoryName = categoryMap[product.category_id] || '';
      const supplierName = supplierMap[product.supplier_id] || '';

      return (
        product.name?.toLowerCase().includes(value) ||
        product.sku?.toLowerCase().includes(value) ||
        categoryName.toLowerCase().includes(value) ||
        supplierName.toLowerCase().includes(value)
      );
    });
  }, [products, search, categoryMap, supplierMap]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Summary
  const totalStock = products.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0
  );

  const lowStockCount = products.filter(
    product => Number(product.quantity) <= Number(product.reorder_level)
  ).length;

  const formatPrice = price =>
    `₹${Number(price || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  // Open add form
  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = product => {
    setEditingId(product.id);

    setForm({
      name: product.name || '',
      sku: product.sku || '',
      category_id: product.category_id ?? '',
      supplier_id: product.supplier_id ?? '',
      cost_price: product.cost_price ?? '',
      selling_price: product.selling_price ?? '',
      quantity: product.quantity ?? '',
      reorder_level: product.reorder_level ?? 10
    });

    setShowForm(true);
  };

  // Handle input changes
  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  // Add or update product
  const handleSubmit = async e => {
    e.preventDefault();

    try {
      setSaving(true);
      setError('');

      const productData = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        category_id: form.category_id ? Number(form.category_id) : null,
        supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
        cost_price: Number(form.cost_price),
        selling_price: Number(form.selling_price),
        quantity: Number(form.quantity),
        reorder_level: Number(form.reorder_level)
      };

      if (
        !productData.name ||
        !productData.sku ||
        form.cost_price === '' ||
        form.selling_price === '' ||
        form.quantity === '' ||
        form.reorder_level === ''
      ) {
        alert('Please fill all required fields.');
        return;
      }

      if (
        productData.cost_price < 0 ||
        productData.selling_price < 0 ||
        productData.quantity < 0 ||
        productData.reorder_level < 0
      ) {
        alert('Prices and stock values cannot be negative.');
        return;
      }

      if (editingId) {
        await API.put(
          `/products/${editingId}`,
          productData,
          authConfig
        );

        alert('Product updated successfully!');
      } else {
        await API.post('/products', productData, authConfig);
        alert('Product added successfully!');
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      setCurrentPage(1);

      await fetchData();

    } catch (err) {
      console.error('Save product error:', err);
      alert(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  // Delete product
  const handleDelete = async id => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this product?'
    );

    if (!confirmed) return;

    try {
      await API.delete(`/products/${id}`, authConfig);
      alert('Product deleted successfully!');
      await fetchData();
    } catch (err) {
      console.error('Delete product error:', err);
      alert(err.response?.data?.message || 'Failed to delete product.');
    }
  };

  const getStockStatus = product => {
    const quantity = Number(product.quantity);
    const reorder = Number(product.reorder_level);

    if (quantity === 0) {
      return {
        label: 'Out of Stock',
        style: 'bg-red-100 text-red-700'
      };
    }

    if (quantity <= reorder) {
      return {
        label: 'Low Stock',
        style: 'bg-yellow-100 text-yellow-700'
      };
    }

    return {
      label: 'In Stock',
      style: 'bg-green-100 text-green-700'
    };
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Products</h1>
          <p className="text-gray-500 mt-1">
            Manage your inventory products
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Products</p>
              <h2 className="text-2xl font-bold text-gray-800 mt-2">
                {products.length.toLocaleString('en-IN')}
              </h2>
            </div>
            <div className="bg-blue-100 text-blue-600 p-3 rounded-lg">
              <Package size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500">Total Stock Units</p>
          <h2 className="text-2xl font-bold text-gray-800 mt-2">
            {totalStock.toLocaleString('en-IN')}
          </h2>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500">Low Stock Products</p>
          <h2 className="text-2xl font-bold text-yellow-600 mt-2">
            {lowStockCount.toLocaleString('en-IN')}
          </h2>
        </div>

      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="relative">
          <Search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search by product name, SKU, category or supplier..."
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          {error}
          <button
            onClick={fetchData}
            className="ml-3 underline font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">

        <div className="p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Product List</h2>
          <p className="text-sm text-gray-500 mt-1">
            Showing {paginatedProducts.length} of {filteredProducts.length.toLocaleString('en-IN')} products
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            No products found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-600 text-sm">
                  <tr>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">SKU</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Supplier</th>
                    <th className="px-5 py-4">Cost Price</th>
                    <th className="px-5 py-4">Selling Price</th>
                    <th className="px-5 py-4">Quantity</th>
                    <th className="px-5 py-4">Stock Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {paginatedProducts.map(product => {
                    const status = getStockStatus(product);

                    return (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4 font-medium text-gray-800">
                          {product.name}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {product.sku}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {categoryMap[product.category_id] || 'Not assigned'}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {supplierMap[product.supplier_id] || 'Not assigned'}
                        </td>

                        <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                          {formatPrice(product.cost_price)}
                        </td>

                        <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                          {formatPrice(product.selling_price)}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {product.quantity}
                        </td>

                        <td className="px-5 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.style}`}>
                            {status.label}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => openEditForm(product)}
                              title="Edit product"
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit size={18} />
                            </button>

                            <button
                              onClick={() => handleDelete(product.id)}
                              title="Delete product"
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-gray-100">
                <p className="text-sm text-gray-500">
                  Page {currentPage} of {totalPages}
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className="p-2 border rounded-lg disabled:opacity-40 hover:bg-gray-50"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <button
                    onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 border rounded-lg disabled:opacity-40 hover:bg-gray-50"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-xl font-bold text-gray-800">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-800"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={150}
                  placeholder="Enter product name"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SKU *
                </label>
                <input
                  name="sku"
                  value={form.sku}
                  onChange={handleChange}
                  required
                  maxLength={50}
                  placeholder="Enter unique SKU"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Supplier
                  </label>
                  <select
                    name="supplier_id"
                    value={form.supplier_id}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cost Price (₹) *
                  </label>
                  <input
                    type="number"
                    name="cost_price"
                    value={form.cost_price}
                    onChange={handleChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="Enter cost price"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    name="selling_price"
                    value={form.selling_price}
                    onChange={handleChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="Enter selling price"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                    min="0"
                    step="1"
                    placeholder="Enter stock quantity"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reorder Level *
                  </label>
                  <input
                    type="number"
                    name="reorder_level"
                    value={form.reorder_level}
                    onChange={handleChange}
                    required
                    min="0"
                    step="1"
                    placeholder="Enter reorder level"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Product'
                      : 'Add Product'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Products;
