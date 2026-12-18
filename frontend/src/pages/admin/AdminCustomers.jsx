import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { RefreshCw, ShieldCheck, ShieldOff, Users } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Pagination from '../../components/admin/Pagination';
import SearchBar from '../../components/admin/SearchBar';
import Spinner from '../../components/Spinner';
import { formatCurrency, formatDate, initials } from '../../utils/format';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: '15' });
      if (search) params.set('search', search);
      const { data } = await api.get(`/admin/customers?${params.toString()}`);
      setCustomers(data.data.customers);
      setPagination(data.data.pagination);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (customer) => {
    setBusy(customer._id);
    try {
      await api.put(`/admin/customers/${customer._id}/toggle`);
      toast.success(customer.isActive ? 'Customer deactivated' : 'Customer activated');
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminHeader title="Customers" subtitle={`${pagination.total} registered customers.`}>
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="card p-4">
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Search by name, email or phone"
          onSubmit={() => {
            setPage(1);
            setSearch(searchInput.trim());
          }}
        />
      </div>

      {loading ? (
        <Spinner label="Loading customers…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total spent</th>
                <th>Joined</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                        {initials(customer.name)}
                      </span>
                      <div>
                        <p className="font-semibold">{customer.name}</p>
                        <p className="text-xs text-ink/40">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td>{customer.phone}</td>
                  <td>{customer.orderCount}</td>
                  <td className="font-semibold">{formatCurrency(customer.totalSpent)}</td>
                  <td className="whitespace-nowrap text-xs text-ink/50">{formatDate(customer.createdAt)}</td>
                  <td>
                    <span className={`badge ${customer.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {customer.isActive ? 'Active' : 'Blocked'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={busy === customer._id}
                      onClick={() => toggle(customer)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${
                        customer.isActive
                          ? 'bg-red-50 text-red-700 hover:bg-red-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {customer.isActive ? <ShieldOff className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                      {customer.isActive ? 'Block' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ink/40">
                    <Users className="mx-auto mb-2 h-8 w-8 text-ink/20" />
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
    </div>
  );
};

export default AdminCustomers;
