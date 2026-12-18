import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ChefHat, Clock, MapPin, PackageCheck, ShoppingBag } from 'lucide-react';
import api from '../services/api';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../utils/format';

const OrderConfirmation = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Loading your order…" />;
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

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <p className="eyebrow mt-5">Thank you</p>
          <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">Your order is confirmed!</h1>
          <p className="mt-2 text-sm text-ink/60">
            We’ve sent the details to your account. Our kitchen is already firing up the stove.
          </p>
        </div>

        <div className="card mt-8 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 bg-cream px-5 py-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-ink/40">Order number</p>
              <p className="font-display text-lg font-semibold">{order.orderNumber}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <p className="text-sm font-semibold">Estimated delivery</p>
                <p className="text-sm text-ink/60">{formatDateTime(order.estimatedDelivery)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <p className="text-sm font-semibold">Delivering to</p>
                <p className="text-sm text-ink/60">
                  {order.shippingAddress?.line1}, {order.shippingAddress?.city}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <PackageCheck className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <p className="text-sm font-semibold">Payment</p>
                <p className="text-sm capitalize text-ink/60">
                  {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online'} · {order.paymentStatus}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ChefHat className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <p className="text-sm font-semibold">Items</p>
                <p className="text-sm text-ink/60">{order.items.length} dishes</p>
              </div>
            </div>
          </div>

          <div className="border-t border-black/5 px-5 py-4">
            <div className="space-y-2">
              {order.items.map((item) => (
                <div key={`${item.product}-${item.name}`} className="flex justify-between text-sm">
                  <span className="text-ink/70">
                    {item.name} <span className="text-ink/40">× {item.quantity}</span>
                  </span>
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-black/5 pt-3 text-sm">
              <div className="flex justify-between text-ink/60">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink/60">
                <span>Taxes</span>
                <span>{formatCurrency(order.tax)}</span>
              </div>
              <div className="flex justify-between text-ink/60">
                <span>Delivery</span>
                <span>{order.deliveryFee === 0 ? 'Free' : formatCurrency(order.deliveryFee)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>− {formatCurrency(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-base font-semibold">
                <span>Total</span>
                <span className="text-maroon-900">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to={`/orders/${order._id}`} className="btn-primary flex-1">
            Track your order
          </Link>
          <Link to="/menu" className="btn-outline flex-1">
            <ShoppingBag className="h-4 w-4" /> Order more
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
