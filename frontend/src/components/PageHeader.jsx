import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const PageHeader = ({ title, subtitle, breadcrumb = [], dark = true }) => (
  <section
    className={`relative overflow-hidden ${
      dark ? 'bg-charcoal text-cream' : 'bg-maroon-50 text-charcoal'
    }`}
  >
    <div className="absolute inset-0 bg-hero-grain opacity-80" />
    <div className="container-x relative py-14 md:py-20">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-cream/50">
        <Link to="/" className={dark ? 'hover:text-gold-300' : 'text-ink/50 hover:text-maroon-900'}>
          Home
        </Link>
        {breadcrumb.map((crumb) => (
          <span key={crumb.label} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3" />
            {crumb.to ? (
              <Link to={crumb.to} className="hover:text-gold-300">
                {crumb.label}
              </Link>
            ) : (
              <span className={dark ? 'text-gold-300' : 'text-maroon-900'}>{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>
      <h1 className={`mt-4 font-display text-4xl font-bold md:text-5xl ${dark ? 'text-cream' : 'text-charcoal'}`}>
        {title}
      </h1>
      {subtitle && (
        <p className={`mt-3 max-w-2xl text-sm md:text-base ${dark ? 'text-cream/60' : 'text-ink/60'}`}>
          {subtitle}
        </p>
      )}
    </div>
  </section>
);

export default PageHeader;
