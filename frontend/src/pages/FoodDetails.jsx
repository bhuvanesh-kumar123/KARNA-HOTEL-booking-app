import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Check,
  ChefHat,
  Clock,
  Flame,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import FoodImage from '../components/FoodImage';
import FoodCard from '../components/FoodCard';
import RatingStars from '../components/RatingStars';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate, initials } from '../utils/format';

const FoodDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '', title: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadReviews = useCallback(async (productId) => {
    if (!productId) return;
    try {
      const res = await api.get(`/products/${productId}/reviews`);
      setReviews(res.data.data.reviews);
    } catch {
      setReviews([]);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get(`/products/${slug}`)
      .then(({ data: res }) => {
        if (!mounted) return;
        setData(res.data);
        loadReviews(res.data.product._id);
      })
      .catch((error) => {
        toast.error(apiError(error));
        navigate('/menu', { replace: true });
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [slug, navigate, loadReviews]);

  const handleAdd = async (goToCart = false) => {
    if (!data) return;
    setAdding(true);
    try {
      await addItem(data.product._id, quantity);
      if (goToCart) navigate('/cart');
    } catch (error) {
      if (error.code === 'AUTH_REQUIRED') {
        toast.error('Please log in to start your order');
        navigate('/login', { state: { from: { pathname: `/menu/${slug}` } } });
      } else toast.error(apiError(error));
    } finally {
      setAdding(false);
    }
  };

  const handleAddRelated = async (product) => {
    try {
      await addItem(product._id);
    } catch (error) {
      if (error.code === 'AUTH_REQUIRED') {
        toast.error('Please log in to start your order');
        navigate('/login');
      } else toast.error(apiError(error));
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/menu/${slug}` } } });
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        product: data.product._id,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
        title: reviewForm.title,
      });
      toast.success('Thank you for your review!');
      setReviewForm({ rating: 5, comment: '', title: '' });
      loadReviews(data.product._id);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <Spinner label="Preparing dish details…" />;
  if (!data) return null;

  const { product, related } = data;
  const price = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice != null;
  const outOfStock = !product.isAvailable || product.stock <= 0;

  return (
    <div>
      <div className="container-x py-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 text-sm text-ink/50 transition hover:text-maroon-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="overflow-hidden rounded-3xl shadow-soft">
              <FoodImage src={product.image} alt={product.name} className="aspect-square w-full" iconClassName="h-16 w-16" />
            </div>
            {product.gallery?.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {product.gallery.slice(0, 4).map((src, i) => (
                  <FoodImage key={i} src={src} alt={`${product.name} ${i + 1}`} className="aspect-square w-full rounded-xl" />
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={product.isVeg ? 'badge-veg' : 'badge-nonveg'}>
                <span className={`h-2 w-2 rounded-full ${product.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                {product.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
              </span>
              {product.isBestseller && (
                <span className="badge-gold">
                  <Flame className="h-3 w-3" /> Bestseller
                </span>
              )}
              {product.category && <span className="badge-maroon">{product.category.name}</span>}
            </div>

            <h1 className="mt-4 font-display text-4xl font-bold text-charcoal">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-ink/60">
              <RatingStars value={product.ratingAverage} count={product.ratingCount} />
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4 text-gold-600" /> {product.preparationTime} min prep
              </span>
              <span className="inline-flex items-center gap-1">
                <ChefHat className="h-4 w-4 text-gold-600" /> Made to order
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-ink/70">{product.description}</p>

            {product.tags?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-white px-3 py-1 text-xs text-ink/60 shadow-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-end gap-3">
              <span className="font-display text-4xl font-bold text-maroon-900">{formatCurrency(price)}</span>
              {hasDiscount && (
                <>
                  <span className="text-lg text-ink/40 line-through">{formatCurrency(product.price)}</span>
                  <span className="badge bg-emerald-50 text-emerald-700">
                    Save {formatCurrency(product.price - price)}
                  </span>
                </>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center rounded-full border border-black/10 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={outOfStock}
                  className="grid h-11 w-11 place-items-center rounded-full text-ink/70 hover:bg-maroon-50 disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 99, q + 1))}
                  disabled={outOfStock}
                  className="grid h-11 w-11 place-items-center rounded-full text-ink/70 hover:bg-maroon-50 disabled:opacity-30"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleAdd(false)}
                disabled={adding || outOfStock}
                className="btn-primary flex-1 sm:flex-none"
              >
                <ShoppingBag className="h-4 w-4" />
                {outOfStock ? 'Out of stock' : adding ? 'Adding…' : 'Add to cart'}
              </button>
              <button
                type="button"
                onClick={() => handleAdd(true)}
                disabled={adding || outOfStock}
                className="btn-gold flex-1 sm:flex-none"
              >
                <Clock className="h-4 w-4" /> Order now
              </button>
            </div>

            {product.stock > 0 && product.stock <= 10 && (
              <p className="mt-3 text-sm font-medium text-amber-600">Only {product.stock} left today!</p>
            )}

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Truck, title: 'Fast delivery', text: 'Hot at your door' },
                { icon: ShieldCheck, title: 'Hygienic', text: 'FSSAI certified' },
                { icon: Check, title: 'Fresh', text: 'Cooked to order' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-center gap-2 rounded-xl bg-white p-3 shadow-sm">
                  <Icon className="h-4 w-4 text-gold-700" />
                  <div>
                    <p className="text-xs font-semibold">{title}</p>
                    <p className="text-[11px] text-ink/50">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-16 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <h2 className="font-display text-2xl font-semibold">Guest reviews</h2>
            {reviews.length === 0 ? (
              <div className="mt-4">
                <EmptyState icon={Star} title="No reviews yet" description="Be the first to review this dish." />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {reviews.map((review) => (
                  <div key={review._id} className="card p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                          {initials(review.user?.name || 'Guest')}
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{review.user?.name || 'Guest'}</p>
                          <p className="text-[11px] text-ink/40">{formatDate(review.createdAt)}</p>
                        </div>
                      </div>
                      <RatingStars value={review.rating} size="h-3.5 w-3.5" showValue={false} />
                    </div>
                    {review.title && <p className="mt-3 font-medium">{review.title}</p>}
                    <p className="mt-1 text-sm text-ink/70">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="card sticky top-24 p-5">
              <h3 className="font-display text-xl font-semibold">Write a review</h3>
              <p className="mt-1 text-sm text-ink/50">
                {user ? 'Share your experience with this dish.' : 'Log in to leave a review.'}
              </p>
              <form onSubmit={submitReview} className="mt-4 space-y-4">
                <div>
                  <label className="label">Your rating</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            star <= reviewForm.rating ? 'fill-gold-500 text-gold-500' : 'text-black/20'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="review-title">Title (optional)</label>
                  <input
                    id="review-title"
                    className="input"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Loved it!"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="review-comment">Comment</label>
                  <textarea
                    id="review-comment"
                    className="input min-h-[100px]"
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    placeholder="Tell us what you loved…"
                    required
                    minLength={3}
                  />
                </div>
                <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                  {submittingReview ? 'Submitting…' : 'Submit review'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {related?.length > 0 && (
          <section className="mt-16">
            <h2 className="font-display text-2xl font-semibold">You may also like</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <FoodCard key={item._id} product={item} onAdd={handleAddRelated} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default FoodDetails;
