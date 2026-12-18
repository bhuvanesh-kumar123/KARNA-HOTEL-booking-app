import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { apiImage } from '../services/api';

const FoodImage = ({ src, alt = 'Food', className = '', iconClassName = 'h-10 w-10' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-maroon-900 via-maroon-800 to-charcoal text-gold-300 ${className}`}
        aria-label={alt}
      >
        <UtensilsCrossed className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={apiImage(src)}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};

export default FoodImage;
