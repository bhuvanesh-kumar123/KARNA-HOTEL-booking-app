import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, BellOff, CheckCheck, Check, Trash2 } from 'lucide-react';
import api, { apiError } from '../services/api';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { formatDateTime } from '../utils/format';

const typeStyles = {
  order: 'bg-maroon-50 text-maroon-800',
  reservation: 'bg-blue-50 text-blue-700',
  offer: 'bg-gold-100 text-gold-800',
  system: 'bg-black/5 text-ink/60',
  review: 'bg-emerald-50 text-emerald-700',
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications);
      setUnread(data.data.unread);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((list) => list.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const markAllRead = async () => {
    setBusy(true);
    try {
      await api.put('/notifications/read-all');
      setNotifications((list) => list.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      const target = notifications.find((n) => n._id === id);
      setNotifications((list) => list.filter((n) => n._id !== id));
      if (target && !target.isRead) setUnread((count) => Math.max(0, count - 1));
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">
            Notifications
            {unread > 0 && (
              <span className="ml-3 align-middle text-sm font-semibold text-maroon-700">{unread} new</span>
            )}
          </h1>
          <p className="mt-1 text-sm text-ink/50">Order updates, reservation confirmations and offers.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/orders" className="btn-outline btn-sm">
            My orders
          </Link>
          {unread > 0 && (
            <button type="button" onClick={markAllRead} disabled={busy} className="btn-primary btn-sm">
              <CheckCheck className="h-4 w-4" /> Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading notifications…" />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title="You’re all caught up"
            description="Order updates and reservation confirmations will appear here."
            actionLabel="Browse the menu"
            actionTo="/menu"
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`card flex items-start gap-4 p-4 ${
                  notification.isRead ? '' : 'border-l-4 border-l-gold-500'
                }`}
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                    typeStyles[notification.type] || typeStyles.system
                  }`}
                >
                  <Bell className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{notification.title}</p>
                    {!notification.isRead && <span className="h-2 w-2 rounded-full bg-gold-500" />}
                  </div>
                  <p className="mt-1 text-sm text-ink/60">{notification.message}</p>
                  <p className="mt-1 text-[11px] text-ink/40">{formatDateTime(notification.createdAt)}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {!notification.isRead && (
                    <button
                      type="button"
                      onClick={() => markRead(notification._id)}
                      className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-emerald-50 hover:text-emerald-600"
                      aria-label="Mark as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(notification._id)}
                    className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
