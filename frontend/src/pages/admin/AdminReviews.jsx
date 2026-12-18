import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, RefreshCw, Trash2, X } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import RatingStars from '../../components/RatingStars';
import FoodImage from '../../components/FoodImage';
import { formatDate, initials } from '../../utils/format';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      const { data } = await api.get(`/reviews?${params.toString()}`);
      setReviews(data.data.reviews);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const setReviewStatus = async (review, next) => {
    setBusy(review._id);
    try {
      await api.put(`/reviews/${review._id}/status`, { status: next });
      toast.success(`Review ${next}`);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (review) => {
    if (!window.confirm('Delete this review permanently?')) return;
    setBusy(review._id);
    try {
      await api.delete(`/reviews/${review._id}`);
      toast.success('Review deleted');
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminHeader title="Reviews" subtitle="Moderate guest feedback and keep the conversation honest.">
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </AdminHeader>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {['', 'pending', 'approved', 'rejected'].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setStatus(s)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium capitalize ${
              status === s ? 'bg-maroon-900 text-cream' : 'bg-white text-ink/60 hover:bg-maroon-50'
            }`}
          >
            {s || 'All reviews'}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading reviews…" />
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div key={review._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                    {initials(review.user?.name || 'Guest')}
                  </span>
                  <div>
                    <p className="font-semibold">{review.user?.name || 'Guest'}</p>
                    <p className="text-xs text-ink/40">{review.user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={review.status} />
                  <span className="text-xs text-ink/40">{formatDate(review.createdAt)}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <FoodImage
                    src={review.product?.image}
                    alt={review.product?.name || 'Dish'}
                    className="h-10 w-10 rounded-lg"
                    iconClassName="h-4 w-4"
                  />
                  <div>
                    <p className="text-sm font-medium">{review.product?.name || 'Deleted item'}</p>
                    <RatingStars value={review.rating} size="h-3.5 w-3.5" />
                  </div>
                </div>
                <div className="flex gap-1">
                  {review.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busy === review._id}
                      onClick={() => setReviewStatus(review, 'approved')}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {review.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busy === review._id}
                      onClick={() => setReviewStatus(review, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy === review._id}
                    onClick={() => remove(review)}
                    className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete review"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {review.title && <p className="mt-3 text-sm font-semibold">{review.title}</p>}
              <p className="mt-1 text-sm text-ink/70">{review.comment}</p>
            </div>
          ))}
          {reviews.length === 0 && <p className="py-10 text-center text-sm text-ink/40">No reviews match this filter.</p>}
        </div>
      )}
    </div>
  );
};

export default AdminReviews;
