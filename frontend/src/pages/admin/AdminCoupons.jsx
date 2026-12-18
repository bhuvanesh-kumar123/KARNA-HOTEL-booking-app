import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, RefreshCw, Tag, Trash2 } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import { formatCurrency, formatDate } from '../../utils/format';

const toLocalInput = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

const defaultForm = () => {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 30);
  return {
    code: '',
    description: '',
    type: 'percentage',
    value: '',
    minOrder: 0,
    maxDiscount: '',
    startsAt: toLocalInput(new Date()),
    expiresAt: toLocalInput(expiry),
    usageLimit: 0,
    perUserLimit: 1,
    isActive: true,
  };
};

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/coupons');
      setCoupons(data.data.coupons);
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
    setForm(defaultForm());
    setOpen(true);
  };

  const openEdit = (coupon) => {
    setEditing(coupon);
    setForm({
      code: coupon.code,
      description: coupon.description || '',
      type: coupon.type,
      value: coupon.value,
      minOrder: coupon.minOrder || 0,
      maxDiscount: coupon.maxDiscount ?? '',
      startsAt: toLocalInput(coupon.startsAt),
      expiresAt: toLocalInput(coupon.expiresAt),
      usageLimit: coupon.usageLimit ?? 0,
      perUserLimit: coupon.perUserLimit ?? 1,
      isActive: coupon.isActive !== false,
    });
    setOpen(true);
  };

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      type: form.type,
      value: Number(form.value),
      minOrder: Number(form.minOrder),
      maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
      startsAt: new Date(form.startsAt).toISOString(),
      expiresAt: new Date(form.expiresAt).toISOString(),
      usageLimit: Number(form.usageLimit),
      perUserLimit: Number(form.perUserLimit),
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await api.put(`/coupons/${editing._id}`, payload);
        toast.success('Coupon updated');
      } else {
        await api.post('/coupons', payload);
        toast.success('Coupon created');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    try {
      await api.delete(`/coupons/${coupon._id}`);
      toast.success('Coupon deleted');
      load();
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const isExpired = (coupon) => coupon.expiresAt && new Date(coupon.expiresAt) < new Date();

  return (
    <div className="space-y-5">
      <AdminHeader title="Coupons & offers" subtitle={`${coupons.length} coupons configured.`}>
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
        <button type="button" onClick={openCreate} className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> New coupon
        </button>
      </AdminHeader>

      {loading ? (
        <Spinner label="Loading coupons…" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {coupons.map((coupon) => (
            <div key={coupon._id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-maroon-900 text-gold-300">
                    <Tag className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-mono text-base font-bold tracking-wider text-maroon-900">{coupon.code}</p>
                    <p className="text-xs text-ink/40">{coupon.description || 'No description'}</p>
                  </div>
                </div>
                <span
                  className={`badge ${
                    !coupon.isActive || isExpired(coupon)
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {isExpired(coupon) ? 'Expired' : coupon.isActive ? 'Active' : 'Paused'}
                </span>
              </div>

              <p className="mt-4 font-display text-xl font-bold">
                {coupon.type === 'percentage' ? `${coupon.value}% off` : `${formatCurrency(coupon.value)} off`}
              </p>
              <div className="mt-2 space-y-1 text-xs text-ink/50">
                <p>Min order {formatCurrency(coupon.minOrder)}</p>
                {coupon.maxDiscount && <p>Max discount {formatCurrency(coupon.maxDiscount)}</p>}
                <p>Expires {formatDate(coupon.expiresAt)}</p>
                <p>
                  Used {coupon.usedCount}
                  {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ' times'}
                </p>
              </div>

              <div className="mt-4 flex gap-2 border-t border-black/5 pt-3">
                <button type="button" onClick={() => openEdit(coupon)} className="btn-outline btn-sm flex-1">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" onClick={() => remove(coupon)} className="btn-ghost btn-sm text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {coupons.length === 0 && (
            <p className="col-span-full py-10 text-center text-sm text-ink/40">No coupons yet.</p>
          )}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.code}` : 'New coupon'}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Code</label>
              <input className="input font-mono uppercase" value={form.code} onChange={(e) => set('code', e.target.value)} required minLength={3} maxLength={20} />
            </div>
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
                <option value="percentage">Percentage</option>
                <option value="flat">Flat amount</option>
              </select>
            </div>
            <div>
              <label className="label">{form.type === 'percentage' ? 'Discount %' : 'Discount ₹'}</label>
              <input type="number" min="1" className="input" value={form.value} onChange={(e) => set('value', e.target.value)} required />
            </div>
            <div>
              <label className="label">Min order (₹)</label>
              <input type="number" min="0" className="input" value={form.minOrder} onChange={(e) => set('minOrder', e.target.value)} />
            </div>
            <div>
              <label className="label">Max discount (₹, optional)</label>
              <input type="number" min="0" className="input" value={form.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} />
            </div>
            <div>
              <label className="label">Total usage limit (0 = unlimited)</label>
              <input type="number" min="0" className="input" value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} />
            </div>
            <div>
              <label className="label">Per-user limit</label>
              <input type="number" min="1" className="input" value={form.perUserLimit} onChange={(e) => set('perUserLimit', e.target.value)} />
            </div>
            <div>
              <label className="label">Starts at</label>
              <input type="datetime-local" className="input" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} required />
            </div>
            <div>
              <label className="label">Expires at</label>
              <input type="datetime-local" className="input" value={form.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={200} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} /> Active
          </label>
          <div className="flex justify-end gap-2 border-t border-black/5 pt-4">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary btn-sm">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create coupon'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCoupons;
