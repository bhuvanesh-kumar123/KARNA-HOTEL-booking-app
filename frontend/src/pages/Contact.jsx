import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { apiError } from '../services/api';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

const Contact = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  // Auth hydrates asynchronously; fill empty contact fields once the user arrives.
  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      name: current.name || user.name || '',
      email: current.email || user.email || '',
      phone: current.phone || user.phone || '',
    }));
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/contact', form);
      toast.success(data.message);
      setSent(true);
      setForm({ ...form, subject: '', message: '' });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Contact us"
        subtitle="Questions, feedback or a large group booking? We’d love to hear from you."
        breadcrumb={[{ label: 'Contact' }]}
      />

      <div className="container-x grid gap-8 py-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          {[
            {
              icon: MapPin,
              title: 'Visit us',
              lines: ['12 Temple Street, Near Meenakshi Amman Temple', 'Madurai, Tamil Nadu 625001'],
            },
            {
              icon: Phone,
              title: 'Call us',
              lines: ['+91 98765 43210', '+91 98765 43211'],
            },
            {
              icon: Mail,
              title: 'Email us',
              lines: ['hello@karnahotel.com', 'orders@karnahotel.com'],
            },
            {
              icon: Clock,
              title: 'Opening hours',
              lines: ['Monday – Sunday', '11:00 AM – 10:30 PM'],
            },
          ].map(({ icon: Icon, title, lines }) => (
            <div key={title} className="card flex gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-700">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                {lines.map((line) => (
                  <p key={line} className="text-sm text-ink/60">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ))}

          <div className="card overflow-hidden">
            <iframe
              title="KARNA HOTEL location"
              src="https://www.openstreetmap.org/export/embed.html?bbox=78.110%2C9.910%2C78.130%2C9.925&layer=mapnik&marker=9.9195%2C78.1195"
              className="h-64 w-full border-0"
              loading="lazy"
            />
            <div className="flex items-center justify-between p-4">
              <p className="text-sm text-ink/60">Madurai, Tamil Nadu</p>
              <a
                href="https://maps.google.com/?q=Meenakshi+Amman+Temple+Madurai"
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-maroon-800 hover:underline"
              >
                Get directions
              </a>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-2xl font-semibold">Send us a message</h2>
          <p className="mt-1 text-sm text-ink/50">We usually respond within a few hours during service.</p>

          {sent ? (
            <div className="mt-6 rounded-xl bg-emerald-50 p-5 text-sm text-emerald-800">
              <p className="font-semibold">Message received!</p>
              <p className="mt-1">Thank you for reaching out. Our team will get back to you shortly.</p>
              <button type="button" onClick={() => setSent(false)} className="btn-outline btn-sm mt-4">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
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
                  <label className="label">Phone (optional)</label>
                  <input
                    className="input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  />
                </div>
              </div>
              <div>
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
                <label className="label">Subject</label>
                <select className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required>
                  <option value="">Select a topic</option>
                  <option>Order enquiry</option>
                  <option>Table reservation</option>
                  <option>Large group / catering</option>
                  <option>Feedback</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label">Message</label>
                <textarea
                  className="input min-h-[140px]"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  required
                  minLength={5}
                  maxLength={2000}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                <Send className="h-4 w-4" /> {loading ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
