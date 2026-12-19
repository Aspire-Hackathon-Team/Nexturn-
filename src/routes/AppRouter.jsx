import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

import { ClientLayout } from '../layouts/ClientLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedAdminRoute } from './ProtectedAdminRoute';

// Client Portal Pages
import { HomePage } from '../pages/client/HomePage';
import { BusinessesPage } from '../pages/client/BusinessesPage';
import { BusinessDetailsPage } from '../pages/client/BusinessDetailsPage';
import { BookingPage } from '../pages/client/BookingPage';
import { BookingConfirmationPage } from '../pages/client/BookingConfirmationPage';
import { LiveQueuePage as ClientLiveQueuePage } from '../pages/client/LiveQueuePage';
import { MyBookingsPage } from '../pages/client/MyBookingsPage';
import { ClientLoginPage } from '../pages/client/ClientLoginPage';
import { ClientRegisterPage } from '../pages/client/ClientRegisterPage';
import { ClientProfilePage } from '../pages/client/ClientProfilePage';

// Admin Console Pages
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { OverviewPage } from '../pages/admin/OverviewPage';
import { AdminLiveQueuePage } from '../pages/admin/LiveQueuePage';
import { AppointmentsPage } from '../pages/admin/AppointmentsPage';
import { CalendarPage } from '../pages/admin/CalendarPage';
import { CustomersPage } from '../pages/admin/CustomersPage';
import { StaffPage } from '../pages/admin/StaffPage';
import { ServicesPage } from '../pages/admin/ServicesPage';
import { BusinessProfilePage } from '../pages/admin/BusinessProfilePage';
import { NotificationsPage } from '../pages/admin/NotificationsPage';
import { ReportsPage } from '../pages/admin/ReportsPage';
import { SettingsPage } from '../pages/admin/SettingsPage';

import { NotFoundPage } from '../pages/NotFoundPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Public Customer Portal */}
        <Route element={<ClientLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/businesses" element={<BusinessesPage />} />
          <Route path="/businesses/:id" element={<BusinessDetailsPage />} />
          <Route path="/book/:businessId" element={<BookingPage />} />
          <Route path="/booking-confirmation" element={<BookingConfirmationPage />} />
          <Route path="/queue" element={<Navigate to="/queue/S-103" replace />} />
          <Route path="/queue/:token" element={<ClientLiveQueuePage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
          <Route path="/login" element={<ClientLoginPage />} />
          <Route path="/register" element={<ClientRegisterPage />} />
          <Route path="/profile" element={<ClientProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Dedicated Admin Login */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected Admin Console */}
        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          }
        >
          <Route index element={<OverviewPage />} />
          <Route path="queue" element={<AdminLiveQueuePage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="staff" element={<StaffPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="business" element={<BusinessProfilePage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
