import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Pagination from '../../components/admin/Pagination';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import FoodImage from '../../components/FoodImage';
import { formatCurrency } from '../../utils/format';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  discountPrice: '',
  category: '',
  isVeg: true,
  image: '',
  preparationTime: 20,
  stock: 100,
  isBestseller: false,
  isAvailable: true,
  tags: '',
};

const toForm = (product) => ({
  name: product.name || '',
  description: product.description || '',
  price: product.price ?? '',
  discountPrice: product.discountPrice ?? '',
  category: product.category?._id || product.category || '',
  isVeg: Boolean(product.isVeg),
  image: product.image || '',
  preparationTime: product.preparationTime ?? 20,
  stock: product.stock ?? 0,
  isBestseller: Boolean(product.isBestseller),
  isAvailable: Boolean(product.isAvailable),
  tags: (product.tags || []).join(', '),
});

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products?available=all&limit=20&page=${page}&sort=newest`);
      setProducts(data.data.products);
      setPagination(data.data.pagination);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
    api
      .get('/categories?all=true')
      .then(({ data }) => setCategories(data.data.categories))
      .catch(() => {});
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, category: categories[0]?._id || '' });
    setOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm(toForm(product));
    setOpen(true);
  };

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const uploadFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('image', file);
      const { data } = await api.post('/upload/image', body);
      set('image', data.data.url);
      toast.success('Image uploaded');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      category: form.category,
      isVeg: form.isVeg,
      image: form.image.trim(),
      preparationTime: Number(form.preparationTime),
      stock: Number(form.stock),
      isBestseller: form.isBestseller,
      isAvailable: form.isAvailable,
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    if (!Number.isFinite(payload.price) || payload.price < 0) {
      toast.error('Please enter a valid price');
      setSaving(false);
      return;
    }
    if (payload.discountPrice != null && payload.discountPrice >= payload.price) {
      toast.error('Discount price must be lower than the regular price');
      setSaving(false);
      return;
    }
    try {
      if (editing) {
        await api.put(`/products/${editing._id}`, payload);
        toast.success('Food item updated');
      } else {
        await api.post('/products', payload);
        toast.success('Food item created');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      toast.success('Food item deleted');
      load();
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  return (
    <div className="space-y-5">
      <AdminHeader title="Food items" subtitle={`${pagination.total} dishes on the menu.`}>
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
        <button type="button" onClick={openCreate} className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> Add item
        </button>
      </AdminHeader>

      {loading ? (
        <Spinner label="Loading menu…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Type</th>
                <th>Flags</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <FoodImage src={product.image} alt={product.name} className="h-11 w-11 rounded-xl" iconClassName="h-4 w-4" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{product.name}</p>
                        <p className="text-xs text-ink/40">/menu/{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-xs text-ink/60">{product.category?.name || '—'}</td>
                  <td>
                    <p className="font-semibold">{formatCurrency(product.effectivePrice ?? product.price)}</p>
                    {product.discountPrice != null && (
                      <p className="text-xs text-ink/40 line-through">{formatCurrency(product.price)}</p>
                    )}
                  </td>
                  <td>{product.stock}</td>
                  <td>
                    <span className={product.isVeg ? 'badge-veg' : 'badge-nonveg'}>
                      {product.isVeg ? 'Veg' : 'Non-veg'}
                    </span>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {product.isBestseller && <span className="badge-gold">Bestseller</span>}
                      {!product.isAvailable && <span className="badge bg-red-50 text-red-700">Hidden</span>}
                    </div>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-maroon-50 hover:text-maroon-800"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(product)}
                        className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ink/40">
                    No food items yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add food item'}
        size="lg"
      >
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Name</label>
              <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} required minLength={2} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Description</label>
              <textarea
                className="input min-h-[90px]"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                required
                minLength={10}
              />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)} required>
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Tags (comma separated)</label>
              <input className="input" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="spicy, curry" />
            </div>
            <div>
              <label className="label">Price (₹)</label>
              <input type="number" min="0" step="1" className="input" value={form.price} onChange={(e) => set('price', e.target.value)} required />
            </div>
            <div>
              <label className="label">Discount price (₹, optional)</label>
              <input type="number" min="0" step="1" className="input" value={form.discountPrice} onChange={(e) => set('discountPrice', e.target.value)} />
            </div>
            <div>
              <label className="label">Preparation time (min)</label>
              <input type="number" min="1" max="240" className="input" value={form.preparationTime} onChange={(e) => set('preparationTime', e.target.value)} />
            </div>
            <div>
              <label className="label">Stock</label>
              <input type="number" min="0" className="input" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label">Image</label>
            <div className="flex gap-2">
              <input className="input" value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadFile(e.target.files?.[0])} />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-outline btn-sm shrink-0">
                <ImagePlus className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload'}
              </button>
            </div>
            {form.image && (
              <div className="mt-3 flex items-center gap-3">
                <FoodImage src={form.image} alt="Preview" className="h-16 w-24 rounded-xl" iconClassName="h-5 w-5" />
                <button type="button" onClick={() => set('image', '')} className="text-xs font-semibold text-red-600 hover:underline">
                  Remove image
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isVeg} onChange={(e) => set('isVeg', e.target.checked)} /> Vegetarian
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isBestseller} onChange={(e) => set('isBestseller', e.target.checked)} /> Bestseller
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isAvailable} onChange={(e) => set('isAvailable', e.target.checked)} /> Visible on menu
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-black/5 pt-4">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary btn-sm">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create item'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminProducts;
