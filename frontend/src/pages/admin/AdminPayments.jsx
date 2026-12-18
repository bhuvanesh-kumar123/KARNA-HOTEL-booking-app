import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Banknote, CreditCard, IndianRupee, RefreshCw, Wallet } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import StatCard from '../../components/admin/StatCard';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/payments');
      setPayments(data.data.payments);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const paid = payments.filter((p) => p.status === 'paid');
    return {
      collected: paid.reduce((sum, p) => sum + p.amount, 0),
      online: paid.filter((p) => p.provider === 'razorpay').reduce((sum, p) => sum + p.amount, 0),
      cod: paid.filter((p) => p.provider === 'cod').reduce((sum, p) => sum + p.amount, 0),
      pending: payments.filter((p) => ['created', 'pending'].includes(p.status)).length,
    };
  }, [payments]);

  const visible = filter ? payments.filter((p) => p.status === filter) : payments;

  return (
    <div className="space-y-5">
      <AdminHeader title="Payments" subtitle="Every transaction, online and cash on delivery.">
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IndianRupee} label="Collected" value={formatCurrency(stats.collected)} tone="emerald" />
        <StatCard icon={CreditCard} label="Online payments" value={formatCurrency(stats.online)} tone="maroon" />
        <StatCard icon={Wallet} label="Cash on delivery" value={formatCurrency(stats.cod)} tone="gold" />
        <StatCard icon={Banknote} label="Pending" value={stats.pending} hint="Awaiting confirmation" tone="blue" />
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {['', 'paid', 'pending', 'created', 'failed', 'refunded'].map((status) => (
          <button
            key={status || 'all'}
            type="button"
            onClick={() => setFilter(status)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium capitalize ${
              filter === status ? 'bg-maroon-900 text-cream' : 'bg-white text-ink/60 hover:bg-maroon-50'
            }`}
          >
            {status || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading payments…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Provider</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((payment) => (
                <tr key={payment._id}>
                  <td className="font-semibold">{payment.order?.orderNumber || '—'}</td>
                  <td>
                    <p className="font-medium">{payment.user?.name || '—'}</p>
                    <p className="text-xs text-ink/40">{payment.user?.email}</p>
                  </td>
                  <td className="capitalize">{payment.provider}</td>
                  <td className="font-semibold">{formatCurrency(payment.amount)}</td>
                  <td>
                    <StatusBadge status={payment.status} />
                  </td>
                  <td className="max-w-[180px] truncate text-xs text-ink/40">{payment.razorpayPaymentId || '—'}</td>
                  <td className="whitespace-nowrap text-xs text-ink/50">{formatDateTime(payment.createdAt)}</td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ink/40">
                    No payments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminPayments;
