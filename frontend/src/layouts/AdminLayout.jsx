import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  ChefHat,
  ClipboardList,
  ExternalLink,
  Home,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu as MenuIcon,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

const groups = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, admin: true },
      { to: '/kitchen', label: 'Kitchen Board', icon: ChefHat, kitchen: true },
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList, admin: true },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3, admin: true },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Food Items', icon: Utensils, admin: true },
      { to: '/admin/categories', label: 'Categories', icon: BookOpen, admin: true },
      { to: '/admin/inventory', label: 'Inventory', icon: Package, admin: true },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/admin/payments', label: 'Payments', icon: Receipt, admin: true },
      { to: '/admin/coupons', label: 'Coupons & Offers', icon: Tag, admin: true },
      { to: '/admin/reservations', label: 'Reservations', icon: CalendarDays, admin: true },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: Users, admin: true },
      { to: '/admin/reviews', label: 'Reviews', icon: Star, admin: true },
      { to: '/admin/staff', label: 'Staff', icon: Users, admin: true },
      { to: '/admin/messages', label: 'Messages', icon: Mail, admin: true },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/admin/settings', label: 'Settings', icon: Settings, admin: true },
      { to: '/notifications', label: 'Notifications', icon: Bell, all: true },
    ],
  },
];

const AdminLayout = () => {
  const { user, isAdmin, isKitchen, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => (item.admin && isAdmin) || (item.kitchen && isKitchen) || item.all),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="min-h-screen bg-[#f4f0e6]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 transform overflow-y-auto bg-charcoal text-cream/80 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Logo light compact />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-4 mb-5 rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-500 text-sm font-bold text-charcoal">
              {initials(user?.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-cream">{user?.name}</p>
              <p className="text-[11px] uppercase tracking-wide text-gold-300">
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>

        <nav className="space-y-6 px-3 pb-8">
          {visibleGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-cream/30">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-gold-500 text-charcoal shadow-gold'
                          : 'text-cream/70 hover:bg-white/5 hover:text-cream'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
          <div className="border-t border-white/10 pt-4">
            <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cream/70 hover:bg-white/5">
              <Home className="h-4 w-4" /> Back to Website <ExternalLink className="ml-auto h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-300 hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </nav>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-charcoal/50 lg:hidden"
        />
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-black/5 bg-[#f4f0e6]/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl bg-white shadow-soft lg:hidden"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-600">
                {isAdmin ? 'Admin Panel' : 'Kitchen'}
              </p>
              <p className="text-sm font-semibold capitalize">
                {location.pathname.replace('/admin/', '').replace('/admin', 'Dashboard').replace('/', ' / ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/menu" className="btn-outline btn-sm hidden sm:inline-flex">
              <ShoppingBag className="h-3.5 w-3.5" /> View Menu
            </Link>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
              {initials(user?.name)}
            </span>
          </div>
        </header>

        <main className="px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
