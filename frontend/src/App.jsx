import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import CustomerLayout from './layouts/CustomerLayout';
import AuthLayout from './layouts/AuthLayout';
import AdminLayout from './layouts/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Spinner from './components/Spinner';

// Customer pages
import Home from './pages/Home';
import About from './pages/About';
import Menu from './pages/Menu';
import FoodDetails from './pages/FoodDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import OrderConfirmation from './pages/OrderConfirmation';
import OrderStatus from './pages/OrderStatus';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import MyOrders from './pages/MyOrders';
import Contact from './pages/Contact';
import Reservation from './pages/Reservation';
import Offers from './pages/Offers';
import Reviews from './pages/Reviews';
import FAQ from './pages/FAQ';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

// Admin & kitchen pages are lazy-loaded so the customer storefront ships a
// much smaller bundle (charts and heavy admin tables load on demand).
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminCoupons = lazy(() => import('./pages/admin/AdminCoupons'));
const AdminReservations = lazy(() => import('./pages/admin/AdminReservations'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'));
const AdminInventory = lazy(() => import('./pages/admin/AdminInventory'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminStaff = lazy(() => import('./pages/admin/AdminStaff'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages'));
const KitchenDashboard = lazy(() => import('./pages/kitchen/KitchenDashboard'));

const App = () => (
  <Suspense
    fallback={
      <div className="grid min-h-screen place-items-center">
        <Spinner label="Loading…" />
      </div>
    }
  >
    <Routes>
    <Route element={<CustomerLayout />}>
      <Route index element={<Home />} />
      <Route path="about" element={<About />} />
      <Route path="menu" element={<Menu />} />
      <Route path="menu/:slug" element={<FoodDetails />} />
      <Route path="cart" element={<Cart />} />
      <Route path="offers" element={<Offers />} />
      <Route path="reviews" element={<Reviews />} />
      <Route path="reservation" element={<Reservation />} />
      <Route path="contact" element={<Contact />} />
      <Route path="faq" element={<FAQ />} />
      <Route path="privacy" element={<Privacy />} />
      <Route path="terms" element={<Terms />} />

      <Route element={<ProtectedRoute />}>
        <Route path="checkout" element={<Checkout />} />
        <Route path="payment/:orderId" element={<Payment />} />
        <Route path="orders" element={<MyOrders />} />
        <Route path="orders/:id" element={<OrderStatus />} />
        <Route path="orders/:id/confirmation" element={<OrderConfirmation />} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Route>

    <Route element={<AuthLayout />}>
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="forgot-password" element={<ForgotPassword />} />
      <Route path="reset-password/:token" element={<ResetPassword />} />
    </Route>

    <Route element={<ProtectedRoute roles={['admin', 'super_admin']} />}>
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="coupons" element={<AdminCoupons />} />
        <Route path="reservations" element={<AdminReservations />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="inventory" element={<AdminInventory />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="staff" element={<AdminStaff />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute roles={['kitchen_staff', 'admin', 'super_admin']} />}>
      <Route path="kitchen" element={<AdminLayout />}>
        <Route index element={<KitchenDashboard />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Route>
    </Routes>
  </Suspense>
);

export default App;
