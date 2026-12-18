import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ClipboardList, RefreshCw } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useCart } from '../context/CartContext';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDateTime, ORDER_STATUSES, statusLabel } from '../utils/format';

const MyOrders = () => {
  const cart = useCart();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: '8' });
      if (status) params.set('status', status);
      const { data } = await api.get(`/orders/my?${params.toString()}`);
      setOrders(data.data.orders);
      setPagination(data.data.pagination);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  const reorder = async (order) => {
    setReordering(order._id);
    try {
      for (const item of order.items) {
        await api.post('/cart', { productId: item.product, quantity: item.quantity });
      }
      await cart.refresh();
      toast.success('Items added back to your cart');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setReordering(null);
    }
  };

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">My orders</h1>
          <p className="mt-1 text-sm text-ink/50">Track current orders and revisit your favourites.</p>
        </div>
        <Link to="/menu" className="btn-outline btn-sm">
          Order again
        </Link>
      </div>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setStatus('');
            setPage(1);
          }}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
            !status ? 'bg-maroon-900 text-cream' : 'bg-white text-ink/60 hover:bg-maroon-50'
          }`}
        >
          All
        </button>
        {ORDER_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
              status === s ? 'bg-maroon-900 text-cream' : 'bg-white text-ink/60 hover:bg-maroon-50'
            }`}
          >
            {statusLabel(s)}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {loading ? (
          <Spinner label="Loading your orders…" />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No orders yet"
            description="When you place your first order, it will appear here with live tracking."
            actionLabel="Browse the menu"
            actionTo="/menu"
          />
        ) : (
          orders.map((order) => (
            <div key={order._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-lg font-semibold">{order.orderNumber}</p>
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.paymentStatus} />
                  </div>
                  <p className="mt-1 text-xs text-ink/40">{formatDateTime(order.createdAt)}</p>
                </div>
                <p className="font-display text-xl font-bold text-maroon-900">{formatCurrency(order.total)}</p>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/60">
                {order.items.slice(0, 4).map((item) => (
                  <span key={`${item.product}-${item.name}`}>
                    {item.name} × {item.quantity}
                  </span>
                ))}
                {order.items.length > 4 && <span>+{order.items.length - 4} more</span>}
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-black/5 pt-4">
                <Link to={`/orders/${order._id}`} className="btn-outline btn-sm">
                  Track order
                </Link>
                <Link to={`/orders/${order._id}/confirmation`} className="btn-ghost btn-sm">
                  View receipt
                </Link>
                {['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'].includes(order.status) && (
                  <button
                    type="button"
                    onClick={() => reorder(order)}
                    disabled={reordering === order._id}
                    className="btn-ghost btn-sm"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${reordering === order._id ? 'animate-spin' : ''}`} />
                    Reorder
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-outline btn-sm">
            Previous
          </button>
          <span className="inline-flex items-center px-3 text-sm text-ink/50">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-outline btn-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default MyOrders;
