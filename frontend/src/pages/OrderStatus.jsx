import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, ChefHat, Clock, MapPin, RefreshCw, XCircle } from 'lucide-react';
import api, { apiError } from '../services/api';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDateTime, statusLabel } from '../utils/format';

const FLOW = [
  { key: 'placed', label: 'Order placed', icon: Check },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: Check },
  { key: 'out_for_delivery', label: 'Out for delivery', icon: MapPin },
  { key: 'delivered', label: 'Delivered', icon: Check },
];

const OrderStatus = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async (silent = false) => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.data.order);
    } catch (error) {
      if (!silent) toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 15000);
    return () => clearInterval(timer);
  }, [load]);

  const cancelOrder = async () => {
    if (!window.confirm('Cancel this order? This cannot be undone.')) return;
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${id}/cancel`, { reason: 'Cancelled by customer' });
      setOrder(data.data.order);
      toast.success('Order cancelled');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Spinner label="Loading live order status…" />;
  if (!order) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="font-display text-2xl font-semibold">Order not found</h1>
        <Link to="/orders" className="btn-primary mt-6">
          My orders
        </Link>
      </div>
    );
  }

  const currentIndex = FLOW.findIndex((s) => s.key === order.status);
  const cancelled = order.status === 'cancelled';
  const canCancel = ['placed', 'confirmed'].includes(order.status);

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Live order status</p>
          <h1 className="mt-1 font-display text-3xl font-bold">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-ink/50">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          <button
            type="button"
            onClick={() => load()}
            className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink/50 shadow-sm hover:text-maroon-900"
            aria-label="Refresh status"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
        {/* Timeline */}
        <div className="card p-6">
          {cancelled ? (
            <div className="flex items-start gap-4 rounded-xl bg-red-50 p-4">
              <XCircle className="h-6 w-6 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-700">Order cancelled</p>
                <p className="mt-1 text-sm text-red-600/70">
                  {order.cancelReason || 'This order was cancelled.'}
                </p>
              </div>
            </div>
          ) : (
            <ol className="relative space-y-6 border-l border-dashed border-black/10 pl-6">
              {FLOW.map((step, index) => {
                const done = index <= currentIndex;
                const active = index === currentIndex;
                const Icon = step.icon;
                const history = order.statusHistory?.find((h) => h.status === step.key);
                return (
                  <li key={step.key} className="relative">
                    <span
                      className={`absolute -left-[37px] grid h-6 w-6 place-items-center rounded-full border-2 ${
                        done
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-black/10 bg-white text-black/20'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    <div className="flex items-center justify-between gap-3">
                      <p className={`text-sm font-semibold ${active ? 'text-maroon-900' : done ? 'text-ink' : 'text-ink/40'}`}>
                        {step.label}
                      </p>
                      {history?.at && <span className="text-[11px] text-ink/40">{formatDateTime(history.at)}</span>}
                    </div>
                    {active && !['delivered'].includes(step.key) && (
                      <p className="mt-1 text-xs text-ink/50">
                        {step.key === 'out_for_delivery'
                          ? 'Your rider is on the way.'
                          : step.key === 'preparing'
                          ? 'Our chefs are cooking your order fresh.'
                          : 'We’ll update this again shortly.'}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          {order.estimatedDelivery && !cancelled && order.status !== 'delivered' && (
            <div className="mt-6 flex items-center gap-2 rounded-xl bg-gold-50 px-4 py-3 text-sm text-gold-800">
              <Clock className="h-4 w-4" /> Estimated arrival: {formatDateTime(order.estimatedDelivery)}
            </div>
          )}

          {canCancel && (
            <button type="button" onClick={cancelOrder} disabled={cancelling} className="btn-outline btn-sm mt-5 text-red-600">
              {cancelling ? 'Cancelling…' : 'Cancel this order'}
            </button>
          )}
        </div>

        {/* Summary */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold">Order summary</h2>
            <div className="mt-3 space-y-2">
              {order.items.map((item) => (
                <div key={`${item.product}-${item.name}`} className="flex justify-between text-sm">
                  <span className="text-ink/70">
                    {item.name} <span className="text-ink/40">× {item.quantity}</span>
                  </span>
                  <span>{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-black/5 pt-3">
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span className="text-maroon-900">{formatCurrency(order.total)}</span>
              </div>
              <p className="mt-1 text-xs capitalize text-ink/50">
                {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online payment'} · {statusLabel(order.paymentStatus)}
              </p>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold">Delivery details</h2>
            <p className="mt-2 text-sm font-medium">{order.contactName}</p>
            <p className="text-sm text-ink/60">{order.contactPhone}</p>
            <p className="mt-2 text-sm text-ink/60">
              {order.shippingAddress?.line1}
              {order.shippingAddress?.line2 ? `, ${order.shippingAddress.line2}` : ''}
              <br />
              {order.shippingAddress?.city}, {order.shippingAddress?.state} — {order.shippingAddress?.pincode}
            </p>
            {order.specialInstructions && (
              <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-xs text-ink/60">
                Note: {order.specialInstructions}
              </p>
            )}
          </div>

          <Link to="/menu" className="btn-primary w-full">
            Order something else
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderStatus;
