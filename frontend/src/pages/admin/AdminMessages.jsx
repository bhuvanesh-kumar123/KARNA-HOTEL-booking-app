import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Mail, MailOpen, Phone, RefreshCw } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import { formatDateTime, initials } from '../../utils/format';

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contact');
      setMessages(data.data.messages);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (message) => {
    setBusy(message._id);
    try {
      await api.put(`/contact/${message._id}/read`);
      setMessages((list) => list.map((m) => (m._id === message._id ? { ...m, isRead: true } : m)));
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(null);
    }
  };

  const unread = messages.filter((m) => !m.isRead).length;
  const visible = filter === 'unread' ? messages.filter((m) => !m.isRead) : messages;

  return (
    <div className="space-y-5">
      <AdminHeader title="Messages" subtitle={`${messages.length} contact messages • ${unread} unread.`}>
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {[
          ['all', 'All messages'],
          ['unread', `Unread (${unread})`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
              filter === value ? 'bg-maroon-900 text-cream' : 'bg-white text-ink/60 hover:bg-maroon-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading messages…" />
      ) : (
        <div className="space-y-3">
          {visible.map((message) => (
            <div key={message._id} className={`card p-5 ${message.isRead ? '' : 'border-l-4 border-l-gold-500'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                    {initials(message.name)}
                  </span>
                  <div>
                    <p className="font-semibold">{message.name}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink/50">
                      <a href={`mailto:${message.email}`} className="inline-flex items-center gap-1 hover:text-maroon-800">
                        <Mail className="h-3 w-3" /> {message.email}
                      </a>
                      {message.phone && (
                        <a href={`tel:${message.phone}`} className="inline-flex items-center gap-1 hover:text-maroon-800">
                          <Phone className="h-3 w-3" /> {message.phone}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-ink/40">{formatDateTime(message.createdAt)}</span>
                  {message.isRead ? (
                    <span className="badge bg-black/5 text-ink/50">
                      <MailOpen className="h-3.5 w-3.5" /> Read
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy === message._id}
                      onClick={() => markRead(message)}
                      className="badge bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <Check className="h-3.5 w-3.5" /> Mark read
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3 font-semibold text-maroon-900">{message.subject}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink/70">{message.message}</p>

              <a
                href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}`}
                className="btn-outline btn-sm mt-4"
              >
                <Mail className="h-3.5 w-3.5" /> Reply by email
              </a>
            </div>
          ))}
          {visible.length === 0 && <p className="py-10 text-center text-sm text-ink/40">No messages to show.</p>}
        </div>
      )}
    </div>
  );
};

export default AdminMessages;
