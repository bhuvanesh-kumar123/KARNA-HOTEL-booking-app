import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, RefreshCw } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Pagination from '../../components/admin/Pagination';
import SearchBar from '../../components/admin/SearchBar';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { formatCurrency, formatDateTime, ORDER_STATUSES, statusLabel } from '../../utils/format';

const nextStatuses = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: '15' });
      if (status) params.set('status', status);
      if (paymentStatus) params.set('paymentStatus', paymentStatus);
      if (search) params.set('search', search);
      const { data } = await api.get(`/admin/orders?${params.toString()}`);
      setOrders(data.data.orders);
      setPagination(data.data.pagination);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [page, status, paymentStatus, search]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (order, next) => {
    setUpdating(true);
    try {
      const { data } = await api.put(`/admin/orders/${order._id}/status`, { status: next, note });
      setOrders((list) => list.map((o) => (o._id === order._id ? data.data.order : o)));
      setSelected((current) => (current && current._id === order._id ? data.data.order : current));
      setNote('');
      toast.success(`Order marked ${statusLabel(next)}`);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminHeader title="Orders" subtitle={`${pagination.total} orders in total. Update statuses and keep customers informed.`}>
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Order #, name or phone"
          onSubmit={() => {
            setPage(1);
            setSearch(searchInput.trim());
          }}
        />
        <select
          className="input w-auto"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
        <select
          className="input w-auto"
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All payments</option>
          {['pending', 'paid', 'failed', 'refunded'].map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading orders…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Placed</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="font-semibold">{order.orderNumber}</td>
                  <td>
                    <p className="font-medium">{order.user?.name || order.contactName}</p>
                    <p className="text-xs text-ink/40">{order.contactPhone}</p>
                  </td>
                  <td className="text-xs text-ink/60">{order.items.reduce((n, i) => n + i.quantity, 0)} items</td>
                  <td className="font-semibold">{formatCurrency(order.total)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>
                    <StatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="whitespace-nowrap text-xs text-ink/50">{formatDateTime(order.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(order);
                        setNote('');
                      }}
                      className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-maroon-50 hover:text-maroon-800"
                      aria-label="View order"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-ink/40">
                    No orders match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.orderNumber} size="lg">
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge status={selected.paymentStatus} />
              <span className="badge bg-black/5 text-ink/60">{selected.paymentMethod?.toUpperCase()}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-black/[0.03] p-3">
                <p className="text-xs uppercase tracking-wide text-ink/40">Customer</p>
                <p className="mt-1 font-semibold">{selected.user?.name || selected.contactName}</p>
                <p className="text-xs text-ink/50">{selected.user?.email}</p>
                <p className="text-xs text-ink/50">{selected.contactPhone}</p>
              </div>
              <div className="rounded-xl bg-black/[0.03] p-3">
                <p className="text-xs uppercase tracking-wide text-ink/40">Delivery address</p>
                <p className="mt-1">
                  {[
                    selected.shippingAddress?.line1,
                    selected.shippingAddress?.line2,
                    selected.shippingAddress?.city,
                    selected.shippingAddress?.state,
                    selected.shippingAddress?.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-black/5">
              <table className="data-table min-w-0">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.items.map((item) => (
                    <tr key={`${item.product}-${item.name}`}>
                      <td>{item.name}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.price * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1 rounded-xl bg-black/[0.03] p-3">
              <div className="flex justify-between"><span className="text-ink/50">Subtotal</span><span>{formatCurrency(selected.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-ink/50">Tax</span><span>{formatCurrency(selected.tax)}</span></div>
              <div className="flex justify-between"><span className="text-ink/50">Delivery</span><span>{formatCurrency(selected.deliveryFee)}</span></div>
              {selected.discount > 0 && (
                <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatCurrency(selected.discount)}</span></div>
              )}
              <div className="flex justify-between border-t border-black/10 pt-2 font-bold"><span>Total</span><span>{formatCurrency(selected.total)}</span></div>
            </div>

            {selected.specialInstructions && (
              <p className="rounded-xl bg-gold-50 p-3 text-xs text-ink/70">
                <strong>Note:</strong> {selected.specialInstructions}
              </p>
            )}

            {selected.statusHistory?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/40">Timeline</p>
                <div className="space-y-2">
                  {[...selected.statusHistory].reverse().map((entry, index) => (
                    <div key={`${entry.status}-${index}`} className="flex items-center gap-3 text-xs">
                      <span className="h-2 w-2 rounded-full bg-gold-500" />
                      <span className="font-medium">{statusLabel(entry.status)}</span>
                      <span className="text-ink/40">{formatDateTime(entry.at)}</span>
                      {entry.note && <span className="text-ink/50">— {entry.note}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {nextStatuses[selected.status]?.length > 0 && (
              <div className="border-t border-black/5 pt-4">
                <label className="label">Update status</label>
                <input
                  className="input mb-2"
                  placeholder="Optional note for the customer"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={200}
                />
                <div className="flex flex-wrap gap-2">
                  {nextStatuses[selected.status].map((next) => (
                    <button
                      key={next}
                      type="button"
                      disabled={updating}
                      onClick={() => updateStatus(selected, next)}
                      className={next === 'cancelled' ? 'btn-outline btn-sm text-red-600' : 'btn-primary btn-sm'}
                    >
                      Mark {statusLabel(next)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminOrders;
