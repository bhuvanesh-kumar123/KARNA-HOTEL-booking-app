import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, IndianRupee, RefreshCw, ShoppingBag, TrendingUp } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import StatCard from '../../components/admin/StatCard';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, statusLabel } from '../../utils/format';

const COLORS = ['#5b0e14', '#c8a45c', '#2f6f4f', '#2563eb', '#b45309', '#6b7280'];

const downloadCsv = (filename, rows) => {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const AdminReports = () => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/admin/reports')
      .then(({ data }) => setReports(data.data))
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const daily = useMemo(
    () =>
      (reports?.daily || []).map((day) => ({
        ...day,
        label: new Date(day.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      })),
    [reports]
  );

  const monthly = useMemo(
    () =>
      (reports?.monthly || []).map((month) => ({
        ...month,
        label: new Date(`${month.month}-01`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      })),
    [reports]
  );

  if (loading) return <Spinner label="Building reports…" />;
  if (!reports) return <p className="text-sm text-ink/50">Could not load reports.</p>;

  const totalRevenue = monthly.reduce((sum, m) => sum + m.revenue, 0);
  const totalOrders = monthly.reduce((sum, m) => sum + m.orders, 0);
  const avgOrder = totalOrders ? totalRevenue / totalOrders : 0;

  const exportReport = () => {
    const rows = [
      ['Month', 'Revenue', 'Orders'],
      ...monthly.map((m) => [m.month, Math.round(m.revenue), m.orders]),
      [],
      ['Product', 'Quantity sold', 'Revenue'],
      ...reports.topProducts.map((p) => [p.name, p.quantity, Math.round(p.revenue)]),
    ];
    downloadCsv('karna-hotel-sales-report.csv', rows);
  };

  return (
    <div className="space-y-5">
      <AdminHeader title="Reports" subtitle="Understand what sells, when, and how customers pay.">
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
        <button type="button" onClick={exportReport} className="btn-primary btn-sm">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </AdminHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={IndianRupee} label="Lifetime revenue" value={formatCurrency(totalRevenue)} tone="emerald" />
        <StatCard icon={ShoppingBag} label="Orders" value={totalOrders} tone="maroon" />
        <StatCard icon={TrendingUp} label="Avg. order value" value={formatCurrency(avgOrder)} tone="gold" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Revenue — last 30 days</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ left: -18, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#2a272366" interval={4} />
                <YAxis tick={{ fontSize: 11 }} stroke="#2a272366" />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Line type="monotone" dataKey="revenue" stroke="#5b0e14" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Monthly revenue</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: -18, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#2a272366" />
                <YAxis tick={{ fontSize: 11 }} stroke="#2a272366" />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Bar dataKey="revenue" fill="#c8a45c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Order status</h2>
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={reports.statusBreakdown} dataKey="count" nameKey="status" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {reports.statusBreakdown.map((entry, index) => (
                    <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value, statusLabel(name)]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/60">
            {reports.statusBreakdown.map((entry, index) => (
              <span key={entry.status} className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                {statusLabel(entry.status)} ({entry.count})
              </span>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Payment status</h2>
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={reports.paymentBreakdown} dataKey="count" nameKey="status" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {reports.paymentBreakdown.map((entry, index) => (
                    <Cell key={entry.status} fill={COLORS[(index + 2) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend formatter={(value) => <span className="text-xs capitalize">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Top products by revenue</h2>
          <div className="mt-4 space-y-3">
            {reports.topProducts.map((product, index) => (
              <div key={product.name} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold-100 text-xs font-bold text-gold-800">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="text-xs text-ink/40">{product.quantity} sold</p>
                </div>
                <p className="text-sm font-semibold">{formatCurrency(product.revenue)}</p>
              </div>
            ))}
            {reports.topProducts.length === 0 && <p className="text-sm text-ink/40">No sales yet.</p>}
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Payment status</th>
              <th>Transactions</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {reports.paymentBreakdown.map((entry) => (
              <tr key={entry.status}>
                <td>
                  <StatusBadge status={entry.status} />
                </td>
                <td>{entry.count}</td>
                <td className="font-semibold">{formatCurrency(entry.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminReports;
