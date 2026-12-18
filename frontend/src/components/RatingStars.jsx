import { Star } from 'lucide-react';

const RatingStars = ({ value = 0, count, size = 'h-4 w-4', showValue = true }) => {
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${size} ${star <= rounded ? 'fill-gold-500 text-gold-500' : 'text-black/20'}`}
          />
        ))}
      </div>
      {showValue && (
        <span className="ml-1 text-xs font-medium text-ink/60">
          {Number(value || 0).toFixed(1)}
          {count != null && ` (${count})`}
        </span>
      )}
    </div>
  );
};

export default RatingStars;
