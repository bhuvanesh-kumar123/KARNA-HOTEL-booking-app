import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Copy, Gift, Percent, Tag } from 'lucide-react';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import { formatCurrency } from '../utils/format';

const Offers = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    api
      .get('/coupons/public')
      .then(({ data }) => setCoupons(data.data.coupons))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      toast.success(`Copied ${code}`);
      setTimeout(() => setCopied(''), 2500);
    } catch {
      toast.error('Could not copy. Please copy manually.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Offers & discounts"
        subtitle="A little something extra on your order. Apply a code at checkout and watch the total drop."
        breadcrumb={[{ label: 'Offers' }]}
      />

      <div className="container-x py-12">
        {loading ? (
          <Spinner label="Loading offers…" />
        ) : coupons.length === 0 ? (
          <div className="card p-10 text-center">
            <Gift className="mx-auto h-10 w-10 text-gold-500" />
            <h2 className="mt-3 font-display text-2xl font-semibold">No active offers right now</h2>
            <p className="mt-2 text-sm text-ink/50">Check back soon — we love a good surprise.</p>
            <Link to="/menu" className="btn-primary mt-6">
              Browse menu
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {coupons.map((coupon) => (
              <div key={coupon._id} className="card relative overflow-hidden">
                <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gold-500/10" />
                <div className="p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-maroon-900 text-gold-300">
                    {coupon.type === 'percentage' ? <Percent className="h-6 w-6" /> : <Tag className="h-6 w-6" />}
                  </span>
                  <p className="mt-4 font-display text-2xl font-bold text-maroon-900">
                    {coupon.type === 'percentage'
                      ? `${coupon.value}% off`
                      : `${formatCurrency(coupon.value)} off`}
                  </p>
                  <p className="mt-1 text-sm text-ink/60">{coupon.description}</p>

                  <div className="mt-4 space-y-1 text-xs text-ink/50">
                    <p>Minimum order: {formatCurrency(coupon.minOrder)}</p>
                    {coupon.maxDiscount && <p>Maximum discount: {formatCurrency(coupon.maxDiscount)}</p>}
                    <p>Valid until: {new Date(coupon.expiresAt).toLocaleDateString('en-IN')}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyCode(coupon.code)}
                    className="mt-5 flex w-full items-center justify-between rounded-xl border border-dashed border-maroon-900/30 bg-maroon-50/50 px-4 py-3 transition hover:border-maroon-900"
                  >
                    <span className="font-mono text-base font-bold tracking-wider text-maroon-900">
                      {coupon.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-maroon-700">
                      {copied === coupon.code ? (
                        <>
                          <Check className="h-4 w-4" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" /> Copy
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            ['Pick an offer', 'Copy the code of an offer that fits your order.'],
            ['Add to cart', 'Shop your favourites and head to checkout.'],
            ['Apply at checkout', 'Paste the code in the coupon box on the cart page.'],
          ].map(([title, text], i) => (
            <div key={title} className="card flex items-start gap-4 p-5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-100 font-bold text-gold-800">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-sm text-ink/60">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-ink/40">
          Offers cannot be combined. Terms apply. Freshly prepared food is non-refundable once
          dispatched.
        </p>
      </div>
    </div>
  );
};

export default Offers;
