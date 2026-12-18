import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Package, Plus, RefreshCw } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import StatCard from '../../components/admin/StatCard';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import FoodImage from '../../components/FoodImage';
import { formatDateTime } from '../../utils/format';

const AdminInventory = () => {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [threshold, setThreshold] = useState('');
  const [restockAmount, setRestockAmount] = useState('10');
  const [saving, setSaving] = useState(false);
  const [onlyLow, setOnlyLow] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/inventory');
      setInventory(data.data.inventory);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (item) => {
    setEditing(item);
    setQuantity(item.quantity);
    setThreshold(item.lowStockThreshold);
    setRestockAmount('10');
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/inventory/${editing._id}`, {
        quantity: Number(quantity),
        lowStockThreshold: Number(threshold),
      });
      toast.success('Inventory updated');
      setEditing(null);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const restock = async () => {
    setSaving(true);
    try {
      await api.put(`/inventory/${editing._id}/restock`, { amount: Number(restockAmount) });
      toast.success('Restocked');
      setEditing(null);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const lowCount = inventory.filter((item) => item.isLowStock).length;
  const totalUnits = inventory.reduce((sum, item) => sum + item.quantity, 0);
  const visible = onlyLow ? inventory.filter((item) => item.isLowStock) : inventory;

  return (
    <div className="space-y-5">
      <AdminHeader title="Inventory" subtitle="Track stock levels and restock before you run out.">
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Package} label="Tracked items" value={inventory.length} tone="maroon" />
        <StatCard icon={AlertTriangle} label="Low stock" value={lowCount} hint="At or below threshold" tone="red" />
        <StatCard icon={Package} label="Total units" value={totalUnits} tone="gold" />
      </div>

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />
          Show low stock only
        </label>
      </div>

      {loading ? (
        <Spinner label="Loading inventory…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Stock</th>
                <th>Threshold</th>
                <th>Unit</th>
                <th>Last restocked</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <FoodImage src={item.product?.image} alt={item.product?.name || 'Item'} className="h-10 w-10 rounded-lg" iconClassName="h-4 w-4" />
                      <span className="font-semibold">{item.product?.name || 'Deleted item'}</span>
                    </div>
                  </td>
                  <td className="font-bold">{item.quantity}</td>
                  <td>{item.lowStockThreshold}</td>
                  <td className="capitalize text-ink/50">{item.unit}</td>
                  <td className="whitespace-nowrap text-xs text-ink/50">
                    {item.lastRestockedAt ? formatDateTime(item.lastRestockedAt) : '—'}
                  </td>
                  <td>
                    <span className={`badge ${item.isLowStock ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {item.isLowStock ? 'Low stock' : 'Healthy'}
                    </span>
                  </td>
                  <td>
                    <button type="button" onClick={() => openEdit(item)} className="btn-outline btn-sm">
                      <Plus className="h-3.5 w-3.5" /> Adjust
                    </button>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ink/40">
                    No inventory records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.product?.name || 'Adjust stock'}>
        {editing && (
          <div className="space-y-5">
            <form onSubmit={save} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Quantity</label>
                  <input type="number" min="0" className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Low stock threshold</label>
                  <input type="number" min="0" className="input" value={threshold} onChange={(e) => setThreshold(e.target.value)} required />
                </div>
              </div>
              <button type="submit" disabled={saving} className="btn-primary btn-sm w-full">
                {saving ? 'Saving…' : 'Set exact quantity'}
              </button>
            </form>

            <div className="border-t border-black/5 pt-4">
              <label className="label">Quick restock</label>
              <div className="flex gap-2">
                <input type="number" min="1" className="input" value={restockAmount} onChange={(e) => setRestockAmount(e.target.value)} />
                <button type="button" onClick={restock} disabled={saving} className="btn-gold btn-sm shrink-0">
                  Add units
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminInventory;
