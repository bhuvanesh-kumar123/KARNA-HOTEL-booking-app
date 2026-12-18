import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Banknote, CreditCard, Loader2, MapPin, Plus, ShieldCheck } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';
import FoodImage from '../components/FoodImage';

const emptyAddress = { label: 'Home', line1: '', line2: '', city: '', state: '', pincode: '', landmark: '' };

const Checkout = () => {
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState(emptyAddress);
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/users/profile')
      .then(({ data }) => {
        const list = data.data.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddress(def._id);
        if (!list.length) setShowNewAddress(true);
        // Hydrate contact details once auth/profile data is available.
        const profileUser = data.data.user;
        if (profileUser) {
          setContactName((current) => current || profileUser.name || '');
          setContactPhone((current) => current || profileUser.phone || '');
        }
      })
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoading(false));
  }, []);

  const addNewAddress = async () => {
    if (!newAddress.line1 || !newAddress.city || !newAddress.state || !/^\d{6}$/.test(newAddress.pincode)) {
      toast.error('Please complete the address and enter a valid 6-digit pincode');
      return null;
    }
    try {
      const { data } = await api.post('/users/addresses', { ...newAddress, isDefault: addresses.length === 0 });
      const list = [...addresses, data.data.address];
      setAddresses(list);
      setSelectedAddress(data.data.address._id);
      setNewAddress(emptyAddress);
      setShowNewAddress(false);
      toast.success('Address saved');
      return data.data.address;
    } catch (error) {
      toast.error(apiError(error));
      return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cart.items.length) {
      toast.error('Your cart is empty');
      navigate('/menu');
      return;
    }
    if (!/^\d{10}$/.test(contactPhone)) {
      toast.error('Please enter a valid 10-digit contact number');
      return;
    }
    // When the new-address form is open it is the source of truth — never
    // silently fall back to a previously selected saved address.
    let address;
    if (showNewAddress) {
      address = await addNewAddress();
      if (!address) return;
    } else {
      address = addresses.find((a) => a._id === selectedAddress);
    }
    if (!address) {
      toast.error('Please select a delivery address');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        contactName,
        contactPhone,
        shippingAddress: {
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          landmark: address.landmark,
        },
        paymentMethod,
        specialInstructions,
      });
      const order = data.data.order;

      if (paymentMethod === 'cod') {
        await api.post('/payments/cod', { orderId: order._id });
        await cart.refresh();
        toast.success('Order placed! Pay on delivery.');
        navigate(`/orders/${order._id}/confirmation`, { replace: true });
      } else {
        await cart.refresh();
        navigate(`/payment/${order._id}`, { replace: true });
      }
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container-x flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-maroon-900" />
      </div>
    );
  }

  if (!cart.items.length) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="font-display text-2xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-sm text-ink/50">Add dishes to your cart before checking out.</p>
        <button type="button" onClick={() => navigate('/menu')} className="btn-primary mt-6">
          Browse menu
        </button>
      </div>
    );
  }

  const { totals } = cart;

  return (
    <div className="container-x py-10">
      <h1 className="font-display text-3xl font-bold md:text-4xl">Checkout</h1>
      <p className="mt-1 text-sm text-ink/50">Review your delivery details and choose how you’d like to pay.</p>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="space-y-6">
          {/* Contact */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-semibold">Contact details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="contactName">Full name</label>
                <input
                  id="contactName"
                  className="input"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="contactPhone">Phone number</label>
                <input
                  id="contactPhone"
                  className="input"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  required
                />
              </div>
            </div>
          </section>

          {/* Address */}
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <MapPin className="h-4 w-4 text-gold-600" /> Delivery address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress((v) => !v)}
                className="inline-flex items-center gap-1 text-sm text-maroon-700 hover:underline"
              >
                <Plus className="h-4 w-4" /> New address
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="mt-4 space-y-2">
                {addresses.map((address) => (
                  <label
                    key={address._id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${
                      selectedAddress === address._id
                        ? 'border-maroon-900 bg-maroon-50/50'
                        : 'border-black/10 hover:border-maroon-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      className="mt-1"
                      checked={selectedAddress === address._id}
                      onChange={() => {
                        setSelectedAddress(address._id);
                        setShowNewAddress(false);
                      }}
                    />
                    <span>
                      <span className="block font-semibold">
                        {address.label} {address.isDefault && <span className="badge-gold ml-1">Default</span>}
                      </span>
                      <span className="mt-0.5 block text-ink/60">
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state} — {address.pincode}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            {showNewAddress && (
              <div className="mt-4 grid gap-3 rounded-xl bg-black/[0.02] p-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label">Address line 1</label>
                  <input
                    className="input"
                    value={newAddress.line1}
                    onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                    placeholder="House no, street"
                  />
                </div>
                <div>
                  <label className="label">Landmark (optional)</label>
                  <input
                    className="input"
                    value={newAddress.landmark}
                    onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">City</label>
                  <input
                    className="input"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">State</label>
                  <input
                    className="input"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Pincode</label>
                  <input
                    className="input"
                    value={newAddress.pincode}
                    onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="6 digits"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => addNewAddress()}
                    className="btn-outline btn-sm"
                  >
                    Save this address
                  </button>
                </div>
              </div>
            )}

            {addresses.length === 0 && !showNewAddress && (
              <p className="mt-3 text-sm text-ink/50">No saved addresses. Add one to continue.</p>
            )}
          </section>

          {/* Payment */}
          <section className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ShieldCheck className="h-4 w-4 text-gold-600" /> Payment method
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                {
                  value: 'cod',
                  icon: Banknote,
                  title: 'Cash on delivery',
                  text: 'Pay when your food arrives',
                },
                {
                  value: 'razorpay',
                  icon: CreditCard,
                  title: 'Pay online',
                  text: 'UPI, cards & net banking',
                },
              ].map(({ value, icon: Icon, title, text }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                    paymentMethod === value
                      ? 'border-maroon-900 bg-maroon-50/50'
                      : 'border-black/10 hover:border-maroon-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    className="mt-1"
                    checked={paymentMethod === value}
                    onChange={() => setPaymentMethod(value)}
                  />
                  <span>
                    <span className="flex items-center gap-2 font-semibold">
                      <Icon className="h-4 w-4" /> {title}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink/50">{text}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 rounded-lg bg-gold-50 px-3 py-2 text-xs text-gold-800">
              Online payments are processed securely by Razorpay. Orders are only marked paid after
              server-side verification.
            </p>
          </section>

          {/* Notes */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-semibold">Special instructions</h2>
            <textarea
              className="input mt-3 min-h-[90px]"
              placeholder="Allergies, spice level, delivery notes…"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              maxLength={500}
            />
          </section>
        </div>

        {/* Summary */}
        <aside>
          <div className="card sticky top-24 p-5">
            <h2 className="font-display text-xl font-semibold">Your order</h2>
            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {cart.items.map(({ product, quantity, lineTotal }) => (
                <div key={product._id} className="flex items-center gap-3">
                  <FoodImage src={product.image} alt={product.name} className="h-12 w-12 rounded-lg" iconClassName="h-4 w-4" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="text-xs text-ink/50">Qty {quantity}</p>
                  </div>
                  <span className="text-sm font-medium">{formatCurrency(lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-black/5 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-ink/60">Subtotal</span>
                <span>{formatCurrency(totals?.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink/60">Taxes</span>
                <span>{formatCurrency(totals?.tax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink/60">Delivery</span>
                <span>{totals?.deliveryFee === 0 ? 'Free' : formatCurrency(totals?.deliveryFee)}</span>
              </div>
              {totals?.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>− {formatCurrency(totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-black/5 pt-3 text-base font-semibold">
                <span>Total</span>
                <span className="font-display text-xl font-bold text-maroon-900">
                  {formatCurrency(totals?.total)}
                </span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Placing order…
                </>
              ) : paymentMethod === 'cod' ? (
                'Place order'
              ) : (
                'Continue to payment'
              )}
            </button>
            <p className="mt-3 text-center text-[11px] text-ink/40">
              By placing an order you agree to our Terms & Conditions.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default Checkout;
