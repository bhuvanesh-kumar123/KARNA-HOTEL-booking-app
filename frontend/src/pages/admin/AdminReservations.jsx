import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays, Check, Phone, RefreshCw, X } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, todayISO } from '../../utils/format';

const statuses = ['pending', 'confirmed', 'completed', 'rejected', 'cancelled'];

const AdminReservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (date) params.set('date', date);
      const { data } = await api.get(`/reservations?${params.toString()}`);
      setReservations(data.data.reservations);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [status, date]);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (reservation, next) => {
    const tableNumber =
      next === 'confirmed'
        ? window.prompt('Assign a table number (optional)', reservation.tableNumber || '') ?? reservation.tableNumber
        : reservation.tableNumber;
    setBusy(reservation._id);
    try {
      await api.put(`/reservations/${reservation._id}/status`, { status: next, tableNumber });
      toast.success(`Reservation ${next}`);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(null);
    }
  };

  const upcoming = reservations.filter((r) => r.date >= todayISO() && r.status === 'pending').length;

  return (
    <div className="space-y-5">
      <AdminHeader
        title="Reservations"
        subtitle={`${reservations.length} reservations shown • ${upcoming} pending upcoming.`}
      >
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatus('')}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
              !status ? 'bg-maroon-900 text-cream' : 'bg-black/5 text-ink/60'
            }`}
          >
            All
          </button>
          {statuses.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium capitalize ${
                status === s ? 'bg-maroon-900 text-cream' : 'bg-black/5 text-ink/60'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-ink/40" />
          <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
          {date && (
            <button type="button" onClick={() => setDate('')} className="text-xs font-semibold text-maroon-700 hover:underline">
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading reservations…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Date & time</th>
                <th>Party</th>
                <th>Table</th>
                <th>Status</th>
                <th>Notes</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reservations.map((reservation) => (
                <tr key={reservation._id}>
                  <td>
                    <p className="font-semibold">{reservation.name}</p>
                    <p className="text-xs text-ink/40">{reservation.email}</p>
                    <a href={`tel:${reservation.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-maroon-700 hover:underline">
                      <Phone className="h-3 w-3" /> {reservation.phone}
                    </a>
                  </td>
                  <td className="whitespace-nowrap">
                    <p className="font-medium">{formatDate(reservation.date)}</p>
                    <p className="text-xs text-ink/40">{reservation.time}</p>
                  </td>
                  <td>{reservation.guests} guests</td>
                  <td>{reservation.tableNumber || '—'}</td>
                  <td>
                    <StatusBadge status={reservation.status} />
                  </td>
                  <td className="max-w-[200px] truncate text-xs text-ink/50">{reservation.notes || '—'}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      {['pending', 'confirmed'].includes(reservation.status) && (
                        <>
                          {reservation.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busy === reservation._id}
                              onClick={() => update(reservation, 'confirmed')}
                              className="grid h-8 w-8 place-items-center rounded-full text-emerald-600 hover:bg-emerald-50"
                              aria-label="Confirm"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy === reservation._id}
                            onClick={() => update(reservation, 'completed')}
                            className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            disabled={busy === reservation._id}
                            onClick={() => update(reservation, reservation.status === 'pending' ? 'rejected' : 'cancelled')}
                            className="grid h-8 w-8 place-items-center rounded-full text-red-600 hover:bg-red-50"
                            aria-label="Cancel"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {reservations.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ink/40">
                    No reservations match these filters.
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

export default AdminReservations;
