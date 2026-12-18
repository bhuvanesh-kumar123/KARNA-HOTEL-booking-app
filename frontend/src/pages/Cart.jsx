import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiError } from '../services/api';
import FoodImage from '../components/FoodImage';
import QuantityStepper from '../components/QuantityStepper';
import EmptyState from '../components/EmptyState';
import { formatCurrency } from '../utils/format';

const Cart = () => {
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [applying, setApplying] = useState(false);

  if (!user) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Log in to see your cart"
          description="Your cart is saved to your account so you can pick up where you left off on any device."
          actionLabel="Log in"
          actionTo="/login"
        />
      </div>
    );
  }

  const { items, totals, coupon, loading } = cart;

  const applyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplying(true);
    try {
      await cart.applyCoupon(couponCode.trim());
      setCouponCode('');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setApplying(false);
    }
  };

  const updateQty = async (productId, quantity) => {
    try {
      await cart.updateQuantity(productId, quantity);
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const removeItem = async (productId) => {
    try {
      await cart.removeItem(productId);
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const checkout = () => {
    if (!items.length) return;
    if (cart.minOrder && totals && totals.subtotal < cart.minOrder) {
      toast.error(`Minimum order value is ${formatCurrency(cart.minOrder)}`);
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="container-x py-10">
      <h1 className="font-display text-3xl font-bold md:text-4xl">Your cart</h1>
      <p className="mt-1 text-sm text-ink/50">
        {items.length ? `${cart.itemCount} item${cart.itemCount > 1 ? 's' : ''} ready for checkout` : 'Your cart is waiting for something delicious.'}
      </p>

      {loading ? (
        <div className="mt-8 space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="skeleton h-28 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Explore our menu and add your favourite dishes to get started."
            actionLabel="Browse menu"
            actionTo="/menu"
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_0.9fr]">
          <div className="space-y-4">
            {items.map(({ product, quantity, lineTotal }) => (
              <div key={product._id} className="card flex gap-4 p-4">
                <Link to={`/menu/${product.slug}`} className="shrink-0">
                  <FoodImage src={product.image} alt={product.name} className="h-24 w-24 rounded-xl sm:h-28 sm:w-28" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link to={`/menu/${product.slug}`} className="font-display text-lg font-semibold hover:text-maroon-900">
                        {product.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink/50">
                        {product.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} · {formatCurrency(lineTotal / quantity)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(product._id)}
                      className="grid h-8 w-8 place-items-center rounded-full text-ink/40 hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <QuantityStepper
                      value={quantity}
                      min={1}
                      max={Math.min(product.stock || 99, 99)}
                      onChange={(q) => updateQty(product._id, q)}
                    />
                    <span className="font-semibold text-maroon-900">{formatCurrency(lineTotal)}</span>
                  </div>
                </div>
              </div>
            ))}

            <Link to="/menu" className="inline-flex items-center gap-2 text-sm text-ink/50 hover:text-maroon-900">
              <ArrowRight className="h-4 w-4 rotate-180" /> Continue shopping
            </Link>
          </div>

          <aside>
            <div className="card sticky top-24 p-5">
              <h2 className="font-display text-xl font-semibold">Order summary</h2>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink/60">Subtotal</span>
                  <span className="font-medium">{formatCurrency(totals?.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Taxes (GST)</span>
                  <span className="font-medium">{formatCurrency(totals?.tax)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Delivery</span>
                  <span className="font-medium">
                    {totals?.deliveryFee === 0 ? (
                      <span className="text-emerald-600">Free</span>
                    ) : (
                      formatCurrency(totals?.deliveryFee)
                    )}
                  </span>
                </div>
                {totals?.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Coupon discount</span>
                    <span className="font-medium">− {formatCurrency(totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-black/5 pt-3 text-base">
                  <span className="font-semibold">Total</span>
                  <span className="font-display text-xl font-bold text-maroon-900">
                    {formatCurrency(totals?.total)}
                  </span>
                </div>
              </div>

              {/* Coupon */}
              <div className="mt-5 border-t border-black/5 pt-4">
                {coupon ? (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <Tag className="h-4 w-4" /> {coupon.code} applied
                    </span>
                    <button type="button" onClick={cart.removeCoupon} className="text-emerald-700/70 hover:text-emerald-900">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={applyCoupon} className="flex gap-2">
                    <input
                      className="input py-2.5"
                      placeholder="Coupon code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    />
                    <button type="submit" disabled={applying} className="btn-outline btn-sm shrink-0">
                      {applying ? '…' : 'Apply'}
                    </button>
                  </form>
                )}
                <Link to="/offers" className="mt-2 inline-block text-xs text-gold-700 hover:underline">
                  View available offers
                </Link>
              </div>

              <button type="button" onClick={checkout} className="btn-primary mt-5 w-full">
                Proceed to checkout <ArrowRight className="h-4 w-4" />
              </button>

              {cart.minOrder > 0 && totals?.subtotal < cart.minOrder && (
                <p className="mt-2 text-center text-xs text-amber-600">
                  Add {formatCurrency(cart.minOrder - totals.subtotal)} more to reach the minimum order.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Cart;
