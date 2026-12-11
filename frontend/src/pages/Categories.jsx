
import { useState, useEffect } from 'react';
import API from '../services/authService';

import {
  Tags,
  Search,
  Plus,
  Edit,
  Trash2,
  X,
  Package
} from 'lucide-react';

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: '',
    description: ''
  });

  // Fetch categories from PostgreSQL
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const token = localStorage.getItem('token');

        const response = await API.get('/categories', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const formattedCategories = response.data.categories.map(
          (category) => ({
            ...category,
            products: 0
          })
        );

        setCategories(formattedCategories);

      } catch (error) {
        console.error('Fetch Categories Error:', error);

        alert(
          error.response?.data?.message ||
          'Failed to fetch categories.'
        );

      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // Search categories
  const filteredCategories = categories.filter((category) =>
    `${category.name} ${category.description || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Open Add Category form
  const openAddForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      description: ''
    });
    setShowForm(true);
  };

  // Open Edit Category form
  const openEditForm = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name,
      description: category.description || ''
    });

    setShowForm(true);
  };

  // Add or Update Category
  const handleSubmit = async (e) => {
    e.preventDefault();

    const categoryName = form.name.trim();

    if (!categoryName) {
      alert('Please enter category name.');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const categoryData = {
        name: categoryName,
        description: form.description
      };

      let response;

      if (editingId !== null) {
        // Update existing category
        response = await API.put(
          `/categories/${editingId}`,
          categoryData,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setCategories((current) =>
          current.map((category) =>
            category.id === editingId
              ? {
                  ...response.data.category,
                  products: category.products
                }
              : category
          )
        );

        alert('Category updated successfully!');

      } else {
        // Add new category
        response = await API.post(
          '/categories',
          categoryData,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setCategories((current) => [
          ...current,
          {
            ...response.data.category,
            products: 0
          }
        ]);

        alert('Category added successfully!');
      }

      setShowForm(false);

      setForm({
        name: '',
        description: ''
      });

      setEditingId(null);

    } catch (error) {
      console.error('Save Category Error:', error);

      alert(
        error.response?.data?.message ||
        'Failed to save category.'
      );
    }
  };

  // Delete Category
  const deleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${category.name}?`
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');

      await API.delete(`/categories/${category.id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setCategories((current) =>
        current.filter((item) => item.id !== category.id)
      );

      alert('Category deleted successfully!');

    } catch (error) {
      console.error('Delete Category Error:', error);

      alert(
        error.response?.data?.message ||
        'Failed to delete category.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <h1 className="text-2xl font-bold text-slate-800">
          Categories Management
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          Organize and manage your inventory categories.
        </p>
      </header>

      <div className="p-6">

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-7">

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Total Categories
              </p>
              <Tags className="text-blue-600" />
            </div>

            <h2 className="text-2xl font-bold mt-3">
              {categories.length}
            </h2>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Total Products Assigned
              </p>
              <Package className="text-green-600" />
            </div>

            <h2 className="text-2xl font-bold mt-3">
              {categories.reduce(
                (sum, category) => sum + category.products,
                0
              )}
            </h2>
          </div>

        </div>

        {/* Category Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">

          <div className="p-5 flex flex-col md:flex-row justify-between gap-4">

            <div>
              <h2 className="text-lg font-bold text-slate-800">
                All Categories
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                View and manage your product categories.
              </p>
            </div>

            <button
              onClick={openAddForm}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-semibold text-sm"
            >
              <Plus size={18} />
              Add Category
            </button>

          </div>

          {/* Search */}
          <div className="px-5 pb-5">
            <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-3">

              <Search size={18} className="text-slate-400" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by category name or description..."
                className="w-full outline-none text-sm"
              />

            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">

              <thead className="bg-slate-50 text-slate-500 text-sm">
                <tr>
                  <th className="px-5 py-4">Category Name</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4">Products</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {loading ? (
                  <tr>
                    <td colSpan="5" className="text-center py-10 text-slate-500">
                      Loading categories...
                    </td>
                  </tr>
                ) : (
                  <>
                    {filteredCategories.map((category) => (
                      <tr key={category.id} className="hover:bg-slate-50">

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                              <Tags size={19} />
                            </div>

                            <span className="font-semibold text-slate-800">
                              {category.name}
                            </span>

                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {category.description || 'No description'}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                          {category.products}
                        </td>

                        <td className="px-5 py-4">
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            Active
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">

                            <button
                              onClick={() => openEditForm(category)}
                              title="Edit category"
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit size={18} />
                            </button>

                            <button
                              onClick={() => deleteCategory(category)}
                              title="Delete category"
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 size={18} />
                            </button>

                          </div>
                        </td>

                      </tr>
                    ))}

                    {filteredCategories.length === 0 && (
                      <tr>
                        <td colSpan="5" className="text-center py-10 text-slate-500">
                          No categories found.
                        </td>
                      </tr>
                    )}
                  </>
                )}

              </tbody>
            </table>
          </div>

          <div className="px-5 py-4 border-t border-slate-100 text-sm text-slate-500">
            Showing {filteredCategories.length} of {categories.length} categories
          </div>

        </div>
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">

          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">

            <div className="flex items-center justify-between mb-6">

              <h2 className="text-xl font-bold text-slate-800">
                {editingId !== null ? 'Edit Category' : 'Add New Category'}
              </h2>

              <button onClick={() => setShowForm(false)}>
                <X size={22} className="text-slate-500" />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="block text-sm font-medium mb-2">
                  Category Name
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter category name"
                  className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>

                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Enter category description"
                  rows="3"
                  className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  {editingId !== null ? 'Update Category' : 'Save Category'}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Categories;
