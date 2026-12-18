import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Quote } from 'lucide-react';
import Logo from '../components/Logo';

const AuthLayout = () => (
  <div className="grid min-h-screen lg:grid-cols-2">
    <div className="relative hidden overflow-hidden bg-charcoal text-cream lg:block">
      <div className="absolute inset-0 bg-hero-grain" />
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1400&q=80')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/70 to-transparent" />
      <div className="relative flex h-full flex-col justify-between p-10">
        <Logo light />
        <div className="max-w-md">
          <Quote className="mb-4 h-9 w-9 text-gold-400" />
          <p className="font-display text-3xl font-semibold leading-snug text-cream">
            “Food is the most primitive form of comfort. Ours comes with three generations of
            spice wisdom.”
          </p>
          <p className="mt-4 text-sm uppercase tracking-[0.25em] text-gold-300">The Karna Family</p>
        </div>
        <p className="text-xs text-cream/40">
          Authentic Indian kitchen · Madurai · Since 1987
        </p>
      </div>
    </div>

    <div className="flex flex-col bg-cream">
      <div className="flex items-center justify-between px-6 py-5">
        <div className="lg:hidden">
          <Logo />
        </div>
        <Link to="/" className="ml-auto inline-flex items-center gap-2 text-sm text-ink/60 hover:text-maroon-900">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  </div>
);

export default AuthLayout;
