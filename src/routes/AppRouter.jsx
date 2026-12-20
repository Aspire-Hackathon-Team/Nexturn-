import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ClientLayout } from '../layouts/ClientLayout';
import { PageLoader } from '../components/feedback/ApiFeedback';
import { HomePage } from '../pages/client/HomePage';
import { BusinessesPage } from '../pages/client/BusinessesPage';
import { BusinessDetailsPage } from '../pages/client/BusinessDetailsPage';
import { BookingPage } from '../pages/client/BookingPage';
import { BookingConfirmationPage } from '../pages/client/BookingConfirmationPage';
import { TokenLookupPage } from '../pages/client/TokenLookupPage';
import { TrackerPage } from '../pages/client/TrackerPage';
import { MyBookingsPage } from '../pages/client/MyBookingsPage';
import { InboxPage } from '../pages/client/InboxPage';
import { ClientProfilePage } from '../pages/client/ClientProfilePage';
import { LoginPage } from '../pages/account/LoginPage';
import { RegisterPage } from '../pages/account/RegisterPage';
import { ForgotPasswordPage, ResetPasswordPage } from '../pages/account/PasswordPages';
import { VerifyEmailPage } from '../pages/account/VerifyEmailPage';
import { AcceptInvitationPage } from '../pages/account/AcceptInvitationPage';
import { RegisterBusinessPage } from '../pages/account/RegisterBusinessPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RequireAuth, RequireMember, RequireRole } from './guards';

// Customers never download the console and its charts.
const page = (load, name) => lazy(() => load().then((module) => ({ default: module[name] })));
const AdminLayout = page(() => import('../layouts/AdminLayout'), 'AdminLayout');
const OverviewPage = page(() => import('../pages/admin/OverviewPage'), 'OverviewPage');
const LiveQueuePage = page(() => import('../pages/admin/LiveQueuePage'), 'LiveQueuePage');
const AppointmentsPage = page(() => import('../pages/admin/AppointmentsPage'), 'AppointmentsPage');
const CalendarPage = page(() => import('../pages/admin/CalendarPage'), 'CalendarPage');
const CustomersPage = page(() => import('../pages/admin/CustomersPage'), 'CustomersPage');
const StaffPage = page(() => import('../pages/admin/StaffPage'), 'StaffPage');
const ServicesPage = page(() => import('../pages/admin/ServicesPage'), 'ServicesPage');
const BusinessProfilePage = page(() => import('../pages/admin/BusinessProfilePage'), 'BusinessProfilePage');
const TeamPage = page(() => import('../pages/admin/TeamPage'), 'TeamPage');
const NotificationsPage = page(() => import('../pages/admin/NotificationsPage'), 'NotificationsPage');
const ReportsPage = page(() => import('../pages/admin/ReportsPage'), 'ReportsPage');
const SettingsPage = page(() => import('../pages/admin/SettingsPage'), 'SettingsPage');

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const signedIn = (element) => <RequireAuth>{element}</RequireAuth>;
const frontDesk = (element) => <RequireRole allow="frontDesk">{element}</RequireRole>;
const owner = (element) => <RequireRole allow="owner">{element}</RequireRole>;

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<ClientLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/businesses" element={<BusinessesPage />} />
            <Route path="/businesses/:slug" element={<BusinessDetailsPage />} />
            <Route path="/book/:slug" element={<BookingPage />} />
            <Route path="/booking-confirmation/:reference" element={signedIn(<BookingConfirmationPage />)} />
            <Route path="/my-bookings" element={signedIn(<MyBookingsPage />)} />
            <Route path="/notifications" element={signedIn(<InboxPage />)} />
            <Route path="/profile" element={signedIn(<ClientProfilePage />)} />
            <Route path="/register-business" element={signedIn(<RegisterBusinessPage />)} />

            <Route path="/queue" element={<TokenLookupPage />} />
            <Route path="/queue/:token" element={<TokenLookupPage />} />

            {/* Links in emails and QR codes lead to these four. The API builds them. */}
            <Route path="/track/:secret" element={<TrackerPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/invitations/accept" element={signedIn(<AcceptInvitationPage />)} />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/admin/login" element={<LoginPage console />} />
          <Route
            path="/admin"
            element={
              <RequireAuth loginPath="/admin/login">
                <RequireMember>
                  <AdminLayout />
                </RequireMember>
              </RequireAuth>
            }
          >
            <Route index element={frontDesk(<OverviewPage />)} />
            <Route path="queue" element={<LiveQueuePage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="customers" element={frontDesk(<CustomersPage />)} />
            <Route path="staff" element={frontDesk(<StaffPage />)} />
            <Route path="services" element={frontDesk(<ServicesPage />)} />
            <Route path="business" element={frontDesk(<BusinessProfilePage />)} />
            <Route path="notifications" element={frontDesk(<NotificationsPage />)} />
            <Route path="settings" element={frontDesk(<SettingsPage />)} />
            <Route path="team" element={owner(<TeamPage />)} />
            <Route path="reports" element={owner(<ReportsPage />)} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
