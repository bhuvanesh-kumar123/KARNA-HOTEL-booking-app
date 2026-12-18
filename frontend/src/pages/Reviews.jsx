import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Quote, Star } from 'lucide-react';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import RatingStars from '../components/RatingStars';
import { formatDate, initials } from '../utils/format';

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reviews/featured')
      .then(({ data }) => setReviews(data.data.reviews))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const average =
    reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <div>
      <PageHeader
        title="Guest reviews"
        subtitle="Honest words from the people who share our tables and our takeaway boxes."
        breadcrumb={[{ label: 'Reviews' }]}
      />

      <div className="container-x py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <p className="font-display text-5xl font-bold text-maroon-900">{average.toFixed(1)}</p>
            <div>
              <RatingStars value={average} size="h-5 w-5" showValue={false} />
              <p className="mt-1 text-sm text-ink/50">Based on {reviews.length} featured reviews</p>
            </div>
          </div>
          <Link to="/menu" className="btn-primary btn-sm">
            Order & review a dish
          </Link>
        </div>

        {loading ? (
          <Spinner label="Loading reviews…" />
        ) : reviews.length === 0 ? (
          <div className="card p-10 text-center">
            <Star className="mx-auto h-10 w-10 text-gold-500" />
            <h2 className="mt-3 font-display text-2xl font-semibold">No reviews yet</h2>
            <p className="mt-2 text-sm text-ink/50">Order a dish and be the first to share your thoughts.</p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <div key={review._id} className="card flex flex-col p-6">
                <Quote className="h-7 w-7 text-gold-400" />
                <RatingStars value={review.rating} size="h-4 w-4" showValue={false} />
                {review.title && <p className="mt-3 font-semibold">{review.title}</p>}
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">“{review.comment}”</p>
                {review.product && (
                  <Link
                    to={`/menu/${review.product.slug}`}
                    className="mt-4 inline-block text-xs font-semibold text-maroon-700 hover:underline"
                  >
                    Reviewed: {review.product.name}
                  </Link>
                )}
                <div className="mt-4 flex items-center gap-3 border-t border-black/5 pt-4">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                    {initials(review.user?.name || 'Guest')}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{review.user?.name || 'Guest'}</p>
                    <p className="text-[11px] text-ink/40">{formatDate(review.createdAt)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Reviews;
