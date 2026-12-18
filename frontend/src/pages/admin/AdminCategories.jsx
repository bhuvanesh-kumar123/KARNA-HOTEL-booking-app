import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import FoodImage from '../../components/FoodImage';

const emptyForm = {
  name: '',
  type: 'both',
  description: '',
  image: '',
  sortOrder: 0,
  isActive: true,
};

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories?all=true');
      setCategories(data.data.categories);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({
      name: category.name || '',
      type: category.type || 'both',
      description: category.description || '',
      image: category.image || '',
      sortOrder: category.sortOrder ?? 0,
      isActive: category.isActive !== false,
    });
    setOpen(true);
  };

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const uploadFile = async (selected) => {
    if (!selected) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('image', selected);
      const { data } = await api.post('/upload/image', body);
      set('image', data.data.url);
      toast.success('Image uploaded');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setUploading(false);
      setFile(null);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      type: form.type,
      description: form.description.trim(),
      image: form.image.trim(),
      sortOrder: Number(form.sortOrder),
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await api.put(`/categories/${editing._id}`, payload);
        toast.success('Category updated');
      } else {
        await api.post('/categories', payload);
        toast.success('Category created');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete “${category.name}”?`)) return;
    try {
      await api.delete(`/categories/${category._id}`);
      toast.success('Category deleted');
      load();
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  return (
    <div className="space-y-5">
      <AdminHeader title="Categories" subtitle={`${categories.length} categories organise the menu.`}>
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
        <button type="button" onClick={openCreate} className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> Add category
        </button>
      </AdminHeader>

      {loading ? (
        <Spinner label="Loading categories…" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <div key={category._id} className="card overflow-hidden">
              <FoodImage src={category.image} alt={category.name} className="h-28 w-full" iconClassName="h-6 w-6" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold">{category.name}</p>
                    <p className="text-xs text-ink/40">/{category.slug}</p>
                  </div>
                  <span className="badge bg-black/5 text-ink/60 capitalize">{category.type.replace('_', ' ')}</span>
                </div>
                <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm text-ink/60">{category.description || 'No description.'}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className={`badge ${category.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {category.isActive ? 'Active' : 'Hidden'}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-maroon-50 hover:text-maroon-800"
                      aria-label="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(category)}
                      className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {categories.length === 0 && (
            <p className="col-span-full py-10 text-center text-sm text-ink/40">No categories yet.</p>
          )}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : 'Add category'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} required minLength={2} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
                <option value="both">Veg & non-veg</option>
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-vegetarian</option>
              </select>
            </div>
            <div>
              <label className="label">Sort order</label>
              <input type="number" className="input" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[80px]" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={300} />
          </div>
          <div>
            <label className="label">Image</label>
            <div className="flex gap-2">
              <input className="input" value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />
              <label className="btn-outline btn-sm shrink-0 cursor-pointer">
                <ImagePlus className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadFile(e.target.files?.[0])} />
              </label>
            </div>
            {file && <p className="mt-1 text-xs text-ink/40">{file.name}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} /> Active on menu
          </label>
          <div className="flex justify-end gap-2 border-t border-black/5 pt-4">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary btn-sm">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCategories;
