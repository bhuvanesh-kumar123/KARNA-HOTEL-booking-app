import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, Loader2, Lock, ShieldCheck } from 'lucide-react';
import api, { apiError } from '../services/api';
import { formatCurrency } from '../utils/format';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
    return undefined;
  });

const Payment = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/orders/${orderId}`)
      .then(({ data }) => {
        setOrder(data.data.order);
        if (data.data.order.paymentStatus === 'paid') {
          navigate(`/orders/${orderId}/confirmation`, { replace: true });
        }
      })
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false));
  }, [orderId, navigate]);

  const handlePay = async () => {
    setPaying(true);
    setError('');
    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) throw new Error('Unable to load the payment gateway. Check your connection.');

      const { data } = await api.post('/payments/create-order', { orderId });
      const payment = data.data;

      const options = {
        key: payment.keyId,
        amount: payment.amount,
        currency: payment.currency,
        name: 'KARNA HOTEL',
        description: `Order ${payment.orderNumber}`,
        image: '/favicon.svg',
        order_id: payment.razorpayOrderId,
        prefill: {
          name: order.contactName,
          contact: order.contactPhone,
        },
        theme: { color: '#5b0e14' },
        handler: async (response) => {
          try {
            await api.post('/payments/verify', {
              orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment successful!');
            navigate(`/orders/${orderId}/confirmation`, { replace: true });
          } catch (err) {
            setError(apiError(err));
            toast.error(apiError(err));
          }
        },
        modal: {
          ondismiss: () => toast('Payment cancelled. Your order is still pending.', { icon: 'ℹ️' }),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response) => {
        setError(response.error?.description || 'Payment failed. Please try again.');
      });
      rzp.open();
    } catch (err) {
      setError(apiError(err));
      toast.error(apiError(err));
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="container-x flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-maroon-900" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="font-display text-2xl font-semibold">Order not found</h1>
        <p className="mt-2 text-sm text-ink/50">{error}</p>
        <button type="button" onClick={() => navigate('/orders')} className="btn-primary mt-6">
          My orders
        </button>
      </div>
    );
  }

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-lg">
        <div className="card overflow-hidden">
          <div className="bg-charcoal px-6 py-6 text-cream">
            <p className="eyebrow text-gold-300">Secure payment</p>
            <h1 className="mt-1 font-display text-2xl font-semibold">Complete your payment</h1>
            <p className="mt-1 text-sm text-cream/60">Order {order.orderNumber}</p>
          </div>
          <div className="p-6">
            <div className="flex items-center justify-between rounded-xl bg-cream px-4 py-3">
              <span className="text-sm text-ink/60">Amount payable</span>
              <span className="font-display text-2xl font-bold text-maroon-900">
                {formatCurrency(order.total)}
              </span>
            </div>

            <ul className="mt-5 space-y-2 text-sm text-ink/60">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Payments secured by Razorpay
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-600" /> UPI, cards and net banking supported
              </li>
              <li className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-600" /> Your card details are never stored
              </li>
            </ul>

            {error && (
              <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <button type="button" onClick={handlePay} disabled={paying} className="btn-primary mt-6 w-full">
              {paying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Opening gateway…
                </>
              ) : (
                <>Pay {formatCurrency(order.total)}</>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(`/orders/${orderId}`)}
              className="btn-ghost mt-2 w-full text-sm"
            >
              Pay later / view order
            </button>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-ink/40">
          Never share your payment credentials with anyone. KARNA HOTEL will never ask for them.
        </p>
      </div>
    </div>
  );
};

export default Payment;
