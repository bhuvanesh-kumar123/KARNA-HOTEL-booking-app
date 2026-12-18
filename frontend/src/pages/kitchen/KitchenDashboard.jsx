import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ChefHat, Clock, Flame, RefreshCw, UtensilsCrossed } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { formatDateTime, statusLabel } from '../../utils/format';

const columns = [
  { key: 'placed', title: 'New', accent: 'border-t-maroon-900', next: ['confirmed'] },
  { key: 'confirmed', title: 'Confirmed', accent: 'border-t-amber-500', next: ['preparing'] },
  { key: 'preparing', title: 'Preparing', accent: 'border-t-blue-500', next: ['ready'] },
  { key: 'ready', title: 'Ready', accent: 'border-t-emerald-500', next: [] },
];

const minutesSince = (date) => Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));

const KitchenDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [, setTick] = useState(0);
  const timer = useRef(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get('/admin/kitchen/orders');
      setOrders(data.data.orders);
      setLastRefresh(new Date());
    } catch (error) {
      if (!silent) toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(() => load(true), 15000);
    const clock = setInterval(() => setTick((t) => t + 1), 30000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [load]);

  const advance = async (order, next) => {
    setBusy(order._id);
    try {
      await api.put(`/admin/orders/${order._id}/status`, { status: next });
      toast.success(`${order.orderNumber} → ${statusLabel(next)}`);
      load(true);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(null);
    }
  };

  const totalItems = orders.reduce((sum, order) => sum + order.items.reduce((n, item) => n + item.quantity, 0), 0);

  return (
    <div className="space-y-5">
      <AdminHeader
        title="Kitchen board"
        subtitle={`${orders.length} active orders • ${totalItems} items in the queue. Auto-refreshes every 15 seconds.`}
      >
        <span className="hidden items-center gap-1.5 text-xs text-ink/40 sm:inline-flex">
          <Clock className="h-3.5 w-3.5" /> Updated {lastRefresh.toLocaleTimeString('en-IN')}
        </span>
        <button type="button" onClick={() => load()} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      {loading ? (
        <Spinner label="Loading kitchen queue…" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => {
            const columnOrders = orders.filter((order) => order.status === column.key);
            return (
              <div key={column.key} className="rounded-2xl bg-white/60 p-2">
                <div className={`flex items-center justify-between rounded-xl border-t-4 bg-white px-3 py-2 shadow-soft ${column.accent}`}>
                  <p className="text-sm font-bold">
                    {column.title}
                    <span className="ml-2 rounded-full bg-black/5 px-2 py-0.5 text-xs text-ink/60">{columnOrders.length}</span>
                  </p>
                  {column.key === 'preparing' && <Flame className="h-4 w-4 text-blue-500" />}
                  {column.key === 'placed' && <ChefHat className="h-4 w-4 text-maroon-800" />}
                  {column.key === 'ready' && <UtensilsCrossed className="h-4 w-4 text-emerald-600" />}
                </div>

                <div className="mt-2 space-y-2">
                  {columnOrders.map((order) => (
                    <div key={order._id} className="rounded-xl border border-black/5 bg-white p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold">{order.orderNumber}</p>
                          <p className="text-[11px] text-ink/40">{formatDateTime(order.createdAt)}</p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            minutesSince(order.createdAt) > 30
                              ? 'bg-red-50 text-red-700'
                              : minutesSince(order.createdAt) > 15
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-black/5 text-ink/50'
                          }`}
                        >
                          {minutesSince(order.createdAt)}m
                        </span>
                      </div>

                      <div className="mt-2 space-y-1 border-t border-dashed border-black/10 pt-2">
                        {order.items.map((item) => (
                          <div key={`${item.product}-${item.name}`} className="flex items-start justify-between gap-2 text-xs">
                            <span className={item.isVeg ? 'text-ink/80' : 'text-ink/80'}>
                              <span className={`mr-1 inline-block h-2 w-2 rounded-sm ${item.isVeg ? 'bg-emerald-500' : 'bg-red-500'}`} />
                              {item.name}
                            </span>
                            <span className="shrink-0 font-bold">×{item.quantity}</span>
                          </div>
                        ))}
                      </div>

                      {order.specialInstructions && (
                        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                          <strong>Note:</strong> {order.specialInstructions}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-black/5 pt-2">
                        <StatusBadge status={order.status} />
                        {column.next.length > 0 && (
                          <button
                            type="button"
                            disabled={busy === order._id}
                            onClick={() => advance(order, column.next[0])}
                            className="btn-primary btn-sm ml-auto px-3 py-1.5 text-[11px]"
                          >
                            Mark {statusLabel(column.next[0])}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {columnOrders.length === 0 && (
                    <p className="py-8 text-center text-xs text-ink/30">Nothing here</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default KitchenDashboard;
