import { Link } from 'react-router-dom';

const Logo = ({ light = false, to = '/', compact = false }) => (
  <Link to={to} className="group flex items-center gap-3">
    <span
      className={`grid h-11 w-11 place-items-center rounded-xl font-display text-lg font-bold shadow-soft transition group-hover:scale-105 ${
        light ? 'bg-gold-500 text-charcoal' : 'bg-maroon-900 text-gold-300'
      }`}
    >
      KH
    </span>
    <span className="leading-tight">
      <span
        className={`block font-display text-lg font-bold tracking-wide ${
          light ? 'text-cream' : 'text-charcoal'
        }`}
      >
        KARNA HOTEL
      </span>
      {!compact && (
        <span className={`block text-[10px] uppercase tracking-[0.28em] ${light ? 'text-gold-300' : 'text-gold-600'}`}>
          Indian Kitchen
        </span>
      )}
    </span>
  </Link>
);

export default Logo;
