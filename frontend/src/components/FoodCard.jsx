import { Link } from 'react-router-dom';
import { Clock, Plus, Flame } from 'lucide-react';
import FoodImage from './FoodImage';
import RatingStars from './RatingStars';
import { formatCurrency } from '../utils/format';

const VegMark = ({ isVeg }) => (
  <span
    className={`grid h-4 w-4 place-items-center rounded-[3px] border ${
      isVeg ? 'border-emerald-600' : 'border-red-600'
    }`}
    title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
  >
    <span className={`h-2 w-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
  </span>
);

const FoodCard = ({ product, onAdd, adding = false }) => {
  const price = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice != null;
  const discountPct = hasDiscount ? Math.round((1 - product.discountPrice / product.price) * 100) : 0;

  return (
    <article className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-gold">
      <Link to={`/menu/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden">
        <FoodImage
          src={product.image}
          alt={product.name}
          className="h-full w-full transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.isBestseller && (
            <span className="badge bg-gold-500 text-charcoal shadow">
              <Flame className="h-3 w-3" /> Bestseller
            </span>
          )}
          {hasDiscount && (
            <span className="badge bg-maroon-900 text-cream">{discountPct}% off</span>
          )}
        </div>
        <span className="absolute right-3 top-3 rounded-lg bg-white/95 p-1.5 shadow">
          <VegMark isVeg={product.isVeg} />
        </span>
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-medium text-cream backdrop-blur">
          <Clock className="h-3 w-3" /> {product.preparationTime} min
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/menu/${product.slug}`} className="font-display text-lg font-semibold leading-tight text-charcoal hover:text-maroon-900">
            {product.name}
          </Link>
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-ink/60">{product.description}</p>

        <div className="mt-2">
          <RatingStars value={product.ratingAverage} count={product.ratingCount} />
        </div>

        <div className="mt-3 flex items-end justify-between pt-1">
          <div className="leading-none">
            <span className="text-lg font-bold text-maroon-900">{formatCurrency(price)}</span>
            {hasDiscount && (
              <span className="ml-2 text-sm text-ink/40 line-through">{formatCurrency(product.price)}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onAdd?.(product)}
            disabled={adding || !product.isAvailable || product.stock <= 0}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-maroon-900 text-cream transition hover:bg-maroon-800 disabled:opacity-40"
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </article>
  );
};

export default FoodCard;
