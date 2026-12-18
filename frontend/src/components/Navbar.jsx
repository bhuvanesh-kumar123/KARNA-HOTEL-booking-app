import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  ShoppingBag,
  User,
  X,
  ChefHat,
  ClipboardList,
  Bell,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { initials } from '../utils/format';
import toast from 'react-hot-toast';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/offers', label: 'Offers' },
  { to: '/reservation', label: 'Reservation' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const { user, isAdmin, isKitchen, logout } = useAuth();
  const { itemCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    setOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-cream/90 backdrop-blur-md">
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-maroon-900 shadow-soft transition hover:bg-maroon-50"
            aria-label="Shopping cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-maroon-900 px-1 text-[10px] font-bold text-cream">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-black/5 bg-white py-1 pl-1 pr-2.5 shadow-soft transition hover:bg-maroon-50"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[100px] truncate text-sm font-medium sm:block">{user.name.split(' ')[0]}</span>
                <ChevronDown className={`h-4 w-4 transition ${userOpen ? 'rotate-180' : ''}`} />
              </button>

              {userOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-black/5 bg-white p-1.5 shadow-soft">
                  <div className="border-b border-black/5 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-ink/50">{user.email}</p>
                    <span className="mt-1 inline-block rounded-full bg-maroon-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-maroon-800">
                      {user.role.replace('_', ' ')}
                    </span>
                  </div>
                  <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-maroon-50">
                    <User className="h-4 w-4" /> Profile
                  </Link>
                  <Link to="/orders" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-maroon-50">
                    <ClipboardList className="h-4 w-4" /> My Orders
                  </Link>
                  <Link to="/notifications" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-maroon-50">
                    <Bell className="h-4 w-4" /> Notifications
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-maroon-50">
                      <LayoutDashboard className="h-4 w-4" /> Admin Dashboard
                    </Link>
                  )}
                  {isKitchen && (
                    <Link to="/kitchen" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-maroon-50">
                      <ChefHat className="h-4 w-4" /> Kitchen Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn-primary btn-sm">
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-charcoal shadow-soft lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-black/5 bg-cream lg:hidden">
          <nav className="container-x flex flex-col gap-1 py-4">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-maroon-900 text-cream' : 'text-ink/80 hover:bg-maroon-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {!user && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-outline btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn-primary btn-sm">
                  Sign up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
