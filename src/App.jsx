import React, { useEffect, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import AOS from 'aos';
import 'aos/dist/aos.css';

// ── Layout
import Navbar      from './components/layout/user/Navbar';
import Footer      from './components/layout/user/Footer';
import AdminLayout from './components/layout/admin/AdminLayout';

// ── Error handling
import ErrorBoundary from './components/common/ErrorBoundary';

// ── User Pages
import Home          from './pages/user/Home';
import About         from './pages/user/About';
import Contact       from './pages/user/Contact';
import Cart          from './pages/user/Cart';
import Checkout      from './pages/user/Checkout';
import Favorites     from './pages/user/Favorites';
import OrderSuccess  from './pages/user/OrderSuccess';
import OrderHistory  from './pages/user/OrderHistory';
import Reservation   from './pages/user/Reservation';
import SearchResults from './pages/user/menu/SearchResults';
import Service       from './pages/user/Service';

// ── Auth Pages
import Login    from './pages/auth/Login';
import Register from './pages/auth/Register';

// ── Admin Guard
import AdminRoute, { AdminOnly } from './components/guards/AdminRoute';

// ── Settings Context
import { SettingsProvider } from './context/SettingsContext';

// ── Admin Pages (lazy-loaded: customers never download this code) ─────
const AdminDashboard         = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageOrders           = lazy(() => import('./pages/admin/ManageOrders'));
const ManageProducts         = lazy(() => import('./pages/admin/ManageProducts'));
const StaffManagement        = lazy(() => import('./pages/admin/StaffManagement'));
const CustomersManagement    = lazy(() => import('./pages/admin/CustomersManagement'));
const ManageCategories       = lazy(() => import('./pages/admin/ManagementCategories'));
const ManageTables           = lazy(() => import('./pages/admin/ManageTables'));
const ManagementSaler        = lazy(() => import('./pages/admin/ManagementSaler'));
const ManageSettings         = lazy(() => import('./pages/admin/ManageSettings.jsx'));
const PaymentManagement      = lazy(() => import('./pages/admin/PaymentManagement.jsx'));
const Backup                 = lazy(() => import('./pages/admin/Backup.jsx'));
const Trash                  = lazy(() => import('./pages/admin/Trash.jsx'));
const Report                 = lazy(() => import('./pages/admin/Report.jsx'));
const FavoriteManagement     = lazy(() => import('./pages/admin/FavoriteManagement.jsx'));
const DeliveryManagement     = lazy(() => import('./pages/admin/DeliveryManagement.jsx'));
const ReservationManagement  = lazy(() => import('./pages/admin/ReservationManagement.jsx'));
const ContactManagement      = lazy(() => import('./pages/admin/ContactManagement.jsx'));
const ReviewManagement       = lazy(() => import('./pages/admin/ReviewManagement.jsx'));

// ── Menu Pages
import AllMenu           from './pages/user/menu/AllMenu';
import MenuCategoryDetail from './pages/user/menu/MenuCategoryDetail';
import ProductDetail     from './pages/user/menu/ProductDetail';
import Category          from './pages/user/menu/Category';

// ── Server wake-up notice (Render free plan sleeps when idle)
import ServerWakeBanner from './components/common/ServerWakeBanner';
import DemoBar from './components/common/DemoBar';
import DemoNotice from './components/common/DemoNotice';

// Scroll to top on every route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

// Resets the error boundary whenever the route changes,
// so navigating away from a broken page recovers automatically.
const RoutesWithBoundary = () => {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary key={pathname}>
      <Routes>

        {/* ── Public / User Routes */}
        <Route path="/"            element={<><Navbar /><Home /><Footer /></>} />
        <Route path="/home"        element={<><Navbar /><Home /><Footer /></>} />
        <Route path="/about"       element={<><Navbar /><About /><Footer /></>} />
        <Route path="/contact"     element={<><Navbar /><Contact /><Footer /></>} />
        <Route path="/reservation" element={<><Navbar /><Reservation /><Footer /></>} />
        <Route path="/service"     element={<><Navbar /><Service /><Footer /></>} />
        <Route path="/search"      element={<><Navbar /><SearchResults /><Footer /></>} />
        <Route path="/login"       element={<Login />} />
        <Route path="/register"    element={<Register />} />

        {/* Menu */}
        <Route path="/menu"                  element={<><Navbar /><AllMenu /><Footer /></>} />
        <Route path="/menu/:slug"            element={<><Navbar /><MenuCategoryDetail /><Footer /></>} />
        <Route path="/menu/product/:id"      element={<><Navbar /><ProductDetail /><Footer /></>} />
        <Route path="/menu/category/all"     element={<><Navbar /><Category /><Footer /></>} />

        {/* Shopping & Orders */}
        <Route path="/favorites"     element={<><Navbar /><Favorites /><Footer /></>} />
        <Route path="/cart"          element={<><Navbar /><Cart /><Footer /></>} />
        <Route path="/checkout"      element={<><Navbar /><Checkout /><Footer /></>} />
        <Route path="/order-success" element={<><Navbar /><OrderSuccess /><Footer /></>} />
        <Route path="/order-history" element={<><Navbar /><OrderHistory /><Footer /></>} />

        {/* ── Admin Routes (Protected) ----- */}
        {/* wrapped in <SettingsProvider> so every admin page
            (Dashboard, POS, Header, Sidebar, etc.) can call useSettings()
            and immediately react to whatever was saved in Settings. */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <SettingsProvider>
                <AdminLayout />
              </SettingsProvider>
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />

          {/* Staff & Admin */}
          <Route path="dashboard"  element={<AdminDashboard />} />
          <Route path="favorites"  element={<FavoriteManagement />} />
          <Route path="pos"        element={<ManagementSaler />} />
          <Route path="orders"     element={<ManageOrders />} />
          <Route path="payments"   element={<PaymentManagement />} />
          <Route path="reservations" element={<ReservationManagement />} />
          <Route path="contacts"   element={<ContactManagement />} />
          <Route path="reviews"    element={<ReviewManagement />} />

          {/* Admin-only */}
          <Route element={<AdminOnly />}>
            <Route path="delivery"   element={<DeliveryManagement />} />
            <Route path="staff"      element={<StaffManagement />} />
            <Route path="customers"  element={<CustomersManagement />} />
            <Route path="products"   element={<ManageProducts />} />
            <Route path="categories" element={<ManageCategories />} />
            <Route path="reports"    element={<Report />} />
            <Route path="backup"     element={<Backup />} />
            <Route path="trash"      element={<Trash />} />
            <Route path="tables"     element={<ManageTables />} />
            <Route path="settings"   element={<ManageSettings />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </ErrorBoundary>
  );
};

const App = () => {
  useEffect(() => {
    AOS.init({ duration: 900, offset: 80, once: true });
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <DemoBar />
      <RoutesWithBoundary />
      <ServerWakeBanner />
      <DemoNotice />
    </Router>
  );
};

export default App;