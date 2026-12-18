import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarDays, CheckCircle2, Clock, Loader2, Users } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import { addDaysISO, todayISO } from '../utils/format';

const Reservation = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    date: todayISO(),
    time: '',
    guests: 2,
    notes: '',
  });
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  const maxDate = useMemo(() => addDaysISO(30), []);

  // Auth hydrates asynchronously; fill empty contact fields once the user arrives.
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      name: f.name || user.name || '',
      email: f.email || user.email || '',
      phone: f.phone || user.phone || '',
    }));
  }, [user]);

  useEffect(() => {
    if (!form.date) return;
    setLoadingSlots(true);
    setForm((f) => ({ ...f, time: '' }));
    api
      .get(`/reservations/availability?date=${form.date}`)
      .then(({ data }) => setSlots(data.data.slots))
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoadingSlots(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.date]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.time) {
      toast.error('Please select a time slot');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/reservations', form);
      setSuccess(data.data.reservation);
      toast.success('Reservation submitted');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="container-x py-16">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <h1 className="mt-5 font-display text-3xl font-bold">Reservation requested</h1>
          <p className="mt-2 text-sm text-ink/60">
            We’ve received your request for <strong>{success.guests} guests</strong> on{' '}
            <strong>{success.date}</strong> at <strong>{success.time}</strong>. Our team will confirm
            shortly.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link to="/menu" className="btn-primary">
              Browse the menu
            </Link>
            <button type="button" onClick={() => setSuccess(null)} className="btn-outline">
              Book another table
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Reserve a table"
        subtitle="Choose a date and time, tell us how many are joining, and we’ll take care of the rest."
        breadcrumb={[{ label: 'Reservation' }]}
      />

      <div className="container-x grid gap-8 py-12 lg:grid-cols-[1.1fr_0.9fr]">
        <form onSubmit={handleSubmit} className="card p-6">
          <h2 className="font-display text-2xl font-semibold">Booking details</h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                minLength={2}
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">
                <CalendarDays className="mr-1 inline h-4 w-4" /> Date
              </label>
              <input
                type="date"
                className="input"
                min={todayISO()}
                max={maxDate}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">
                <Users className="mr-1 inline h-4 w-4" /> Guests
              </label>
              <select
                className="input"
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} guest{i > 0 ? 's' : ''}
                  </option>
                ))}
                <option value={15}>15 guests (large group)</option>
                <option value={20}>20 guests (large group)</option>
              </select>
            </div>
          </div>

          <div className="mt-5">
            <label className="label">
              <Clock className="mr-1 inline h-4 w-4" /> Available time slots
            </label>
            {loadingSlots ? (
              <div className="flex items-center gap-2 py-4 text-sm text-ink/50">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking availability…
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.isAvailable}
                    onClick={() => setForm({ ...form, time: slot.time })}
                    className={`rounded-xl border px-2 py-2 text-xs font-medium transition ${
                      form.time === slot.time
                        ? 'border-maroon-900 bg-maroon-900 text-cream'
                        : slot.isAvailable
                        ? 'border-black/10 bg-white text-ink/70 hover:border-maroon-400'
                        : 'cursor-not-allowed border-black/5 bg-black/[0.03] text-ink/25 line-through'
                    }`}
                  >
                    {slot.time}
                    <span className="mt-0.5 block text-[10px] font-normal opacity-70">
                      {slot.isAvailable ? `${slot.available} seats` : 'Full'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5">
            <label className="label">Special requests (optional)</label>
            <textarea
              className="input min-h-[90px]"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Window seat, birthday, high chair, dietary needs…"
              maxLength={500}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full">
            {submitting ? 'Submitting…' : 'Request reservation'}
          </button>
          <p className="mt-3 text-center text-xs text-ink/40">
            Reservations are confirmed by our team. You may be contacted to verify details.
          </p>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-charcoal p-6 text-cream">
            <p className="eyebrow text-gold-300">Good to know</p>
            <h3 className="mt-2 font-display text-2xl font-semibold">Before you book</h3>
            <ul className="mt-4 space-y-3 text-sm text-cream/70">
              {[
                'Tables are held for 15 minutes past the reserved time.',
                'Groups of 12+ are handled by our events team — we’ll call to confirm.',
                'We can accommodate most dietary requirements with advance notice.',
                'For same-day bookings, please call us directly.',
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <p className="text-sm font-semibold">Prefer to talk?</p>
            <p className="mt-1 text-sm text-ink/60">
              Call us at{' '}
              <a href="tel:+919876543210" className="font-semibold text-maroon-800 hover:underline">
                +91 98765 43210
              </a>{' '}
              between 11 AM and 10 PM.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Reservation;
