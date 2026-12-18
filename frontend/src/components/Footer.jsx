import { Link } from 'react-router-dom';
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Twitter } from 'lucide-react';
import Logo from './Logo';

const Footer = () => (
  <footer className="mt-24 bg-charcoal text-cream/80">
    <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
      <div>
        <Logo light />
        <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/60">
          Authentic Indian vegetarian and non-vegetarian cuisine, cooked with heirloom spices and
          served with warmth since 1987.
        </p>
        <div className="mt-5 flex gap-3">
          {[
            { Icon: Instagram, href: 'https://instagram.com' },
            { Icon: Facebook, href: 'https://facebook.com' },
            { Icon: Twitter, href: 'https://x.com' },
          ].map(({ Icon, href }, i) => (
            <a
              key={i}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-cream/70 transition hover:bg-gold-500 hover:text-charcoal"
            >
              <Icon className="h-4 w-4" />
            </a>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-display text-lg text-gold-300">Explore</h4>
        <ul className="mt-4 space-y-2.5 text-sm">
          {[
            ['Full Menu', '/menu'],
            ['Vegetarian', '/menu?diet=veg'],
            ['Non-Vegetarian', '/menu?diet=nonveg'],
            ['Offers', '/offers'],
            ['Reviews', '/reviews'],
            ['Reservation', '/reservation'],
          ].map(([label, to]) => (
            <li key={to}>
              <Link to={to} className="transition hover:text-gold-300">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4 className="font-display text-lg text-gold-300">Information</h4>
        <ul className="mt-4 space-y-2.5 text-sm">
          {[
            ['About Us', '/about'],
            ['Contact Us', '/contact'],
            ['FAQ', '/faq'],
            ['Privacy Policy', '/privacy'],
            ['Terms & Conditions', '/terms'],
            ['My Orders', '/orders'],
          ].map(([label, to]) => (
            <li key={to}>
              <Link to={to} className="transition hover:text-gold-300">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4 className="font-display text-lg text-gold-300">Visit Us</h4>
        <ul className="mt-4 space-y-3 text-sm">
          <li className="flex gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
            <span>12 Temple Street, Near Meenakshi Amman Temple, Madurai, Tamil Nadu 625001</span>
          </li>
          <li className="flex items-center gap-3">
            <Phone className="h-4 w-4 shrink-0 text-gold-400" />
            <a href="tel:+919876543210" className="hover:text-gold-300">
              +91 98765 43210
            </a>
          </li>
          <li className="flex items-center gap-3">
            <Mail className="h-4 w-4 shrink-0 text-gold-400" />
            <a href="mailto:hello@karnahotel.com" className="hover:text-gold-300">
              hello@karnahotel.com
            </a>
          </li>
          <li className="flex items-center gap-3">
            <Clock className="h-4 w-4 shrink-0 text-gold-400" />
            <span>Daily · 11:00 AM – 10:30 PM</span>
          </li>
        </ul>
      </div>
    </div>

    <div className="border-t border-white/10">
      <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-cream/40 sm:flex-row">
        <p>© {new Date().getFullYear()} KARNA HOTEL. All rights reserved.</p>
        <p>Made with care in Madurai, India.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
