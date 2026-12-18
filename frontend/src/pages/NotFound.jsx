import { Link } from 'react-router-dom';
import { Compass, Home, UtensilsCrossed } from 'lucide-react';

const NotFound = () => (
  <div className="container-x flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
    <span className="grid h-20 w-20 place-items-center rounded-full bg-maroon-50 text-maroon-900">
      <Compass className="h-10 w-10" />
    </span>
    <p className="mt-6 font-display text-7xl font-bold text-maroon-900">404</p>
    <h1 className="mt-2 font-display text-3xl font-semibold">This table isn’t set</h1>
    <p className="mt-3 max-w-md text-sm text-ink/60">
      The page you’re looking for may have moved, or the link might be mistyped. Let’s get you back to
      something delicious.
    </p>
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <Link to="/" className="btn-primary">
        <Home className="h-4 w-4" /> Back home
      </Link>
      <Link to="/menu" className="btn-outline">
        <UtensilsCrossed className="h-4 w-4" /> Browse the menu
      </Link>
    </div>
  </div>
);

export default NotFound;
