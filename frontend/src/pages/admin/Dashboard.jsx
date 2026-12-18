import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CalendarDays,
  ChefHat,
  IndianRupee,
  Package,
  ShoppingBag,
  Star,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import StatCard from '../../components/admin/StatCard';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then(({ data: res }) => setData(res.data))
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading dashboard…" />;
  if (!data) return <p className="text-sm text-ink/50">Could not load analytics.</p>;

  const dailySales = data.dailySales.map((day) => ({
    ...day,
    label: new Date(day.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
  }));

  const monthlyRevenue = data.monthlyRevenue.map((month) => ({
    ...month,
    label: new Date(`${month.month}-01`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
  }));

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Dashboard"
        subtitle="A live snapshot of sales, orders and kitchen activity."
      >
        <Link to="/admin/reports" className="btn-outline btn-sm">
          View reports
        </Link>
        <Link to="/admin/orders" className="btn-primary btn-sm">
          Manage orders
        </Link>
      </AdminHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IndianRupee} label="Total revenue" value={formatCurrency(data.revenue)} hint="Paid, non-cancelled orders" tone="emerald" />
        <StatCard icon={ShoppingBag} label="Total orders" value={data.totalOrders} hint={`${data.todayOrders} today`} tone="maroon" />
        <StatCard icon={Users} label="Customers" value={data.totalCustomers} hint="Registered accounts" tone="gold" />
        <StatCard icon={TrendingUp} label="Avg. order value" value={formatCurrency(data.averageOrderValue)} hint={`${data.monthOrders} orders this month`} tone="blue" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/admin/orders" className="card flex items-center justify-between p-4 transition hover:shadow-lg">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink/50">Active orders</p>
            <p className="mt-1 font-display text-2xl font-bold">{data.pendingOrders}</p>
          </div>
          <ChefHat className="h-8 w-8 text-maroon-800" />
        </Link>
        <Link to="/admin/inventory" className="card flex items-center justify-between p-4 transition hover:shadow-lg">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink/50">Low stock items</p>
            <p className="mt-1 font-display text-2xl font-bold">{data.lowStock}</p>
          </div>
          <Package className="h-8 w-8 text-amber-600" />
        </Link>
        <Link to="/admin/reservations" className="card flex items-center justify-between p-4 transition hover:shadow-lg">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink/50">Pending reservations</p>
            <p className="mt-1 font-display text-2xl font-bold">{data.pendingReservations}</p>
          </div>
          <CalendarDays className="h-8 w-8 text-blue-600" />
        </Link>
        <Link to="/admin/reviews" className="card flex items-center justify-between p-4 transition hover:shadow-lg">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink/50">Reviews to moderate</p>
            <p className="mt-1 font-display text-2xl font-bold">{data.pendingReviews}</p>
          </div>
          <Star className="h-8 w-8 text-gold-600" />
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Revenue — last 7 days</h2>
            <span className="text-xs text-ink/40">{formatCurrency(dailySales.reduce((sum, d) => sum + d.revenue, 0))}</span>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySales} margin={{ left: -18, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5b0e14" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#5b0e14" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#2a272366" />
                <YAxis tick={{ fontSize: 11 }} stroke="#2a272366" />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Area type="monotone" dataKey="revenue" stroke="#5b0e14" strokeWidth={2} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Monthly revenue</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue} margin={{ left: -18, right: 8, top: 8 }}>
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

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-maroon-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Placed</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="font-semibold">{order.orderNumber}</td>
                    <td>{order.user?.name || order.contactName}</td>
                    <td>{formatCurrency(order.total)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="whitespace-nowrap text-xs text-ink/50">{formatDateTime(order.createdAt)}</td>
                  </tr>
                ))}
                {data.recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-ink/40">
                      No orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold">Popular items</h2>
            <div className="mt-4 space-y-3">
              {data.popularItems.length === 0 && <p className="text-sm text-ink/40">No sales data yet.</p>}
              {data.popularItems.map((item, index) => (
                <div key={item.name} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold-100 text-xs font-bold text-gold-800">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-ink/40">{item.quantity} sold</p>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(item.revenue)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold">Needs attention</h2>
            <div className="mt-4 space-y-2 text-sm">
              <Link to="/admin/messages" className="flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5 hover:bg-black/5">
                <span className="flex items-center gap-2"><Bell className="h-4 w-4 text-maroon-700" /> Unread messages</span>
                <span className="font-bold">{data.unreadMessages}</span>
              </Link>
              <Link to="/admin/inventory" className="flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5 hover:bg-black/5">
                <span className="flex items-center gap-2"><Package className="h-4 w-4 text-amber-600" /> Low stock</span>
                <span className="font-bold">{data.lowStock}</span>
              </Link>
              <Link to="/admin/reviews" className="flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5 hover:bg-black/5">
                <span className="flex items-center gap-2"><Star className="h-4 w-4 text-gold-600" /> Pending reviews</span>
                <span className="font-bold">{data.pendingReviews}</span>
              </Link>
              <Link to="/admin/reservations" className="flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5 hover:bg-black/5">
                <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-blue-600" /> Reservations</span>
                <span className="font-bold">{data.pendingReservations}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-maroon-50 text-maroon-800">
            <Utensils className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">Keep the menu fresh</p>
            <p className="text-xs text-ink/50">Add seasonal specials and mark bestsellers to boost conversions.</p>
          </div>
        </div>
        <Link to="/admin/products" className="btn-outline btn-sm">
          Manage food items
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
