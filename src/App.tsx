import React, { useEffect } from 'react';
import { AppLink } from './components/AppLink';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { AppProvider, useApp } from './context/AppContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminBookingDetailPage } from './pages/AdminBookingDetailPage';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminVenueFormPage } from './pages/AdminVenueFormPage';
import { AdminVenuesPage } from './pages/AdminVenuesPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { CompanyStorefrontPage } from './pages/CompanyStorefrontPage';
import { ContactPage } from './pages/ContactPage';
import { ExploreVenuesPage } from './pages/ExploreVenuesPage';
import { FaqPage } from './pages/FaqPage';
import { HomePage } from './pages/HomePage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { PartnerBookingDetailPage } from './pages/PartnerBookingDetailPage';
import { PartnerBookingsPage } from './pages/PartnerBookingsPage';
import { PartnerOverviewPage } from './pages/PartnerOverviewPage';
import { PartnerVenueFormPage } from './pages/PartnerVenueFormPage';
import { PartnerVenuesPage } from './pages/PartnerVenuesPage';
import { RegisterPage } from './pages/RegisterPage';
import { RequestBookingPage } from './pages/RequestBookingPage';
import { SignInPage } from './pages/SignInPage';
import { Venue3DTourPage } from './pages/Venue3DTourPage';
import { VenueDetailPage } from './pages/VenueDetailPage';

function getPageTitle(path: string): string {
  if (path === '/') return 'Find the perfect space · Venueora';
  if (path === '/venues') return 'Explore Venues · Venueora';
  if (path === '/companies') return 'Venue Companies · Venueora';
  if (/^\/companies\/[a-z0-9-]+$/i.test(path)) return 'Company Storefront · Venueora';
  if (path === '/tour-3d' || /^\/venues\/[a-zA-Z0-9_-]+\/3d$/.test(path)) {
    return '3D Venue Tour · Venueora';
  }
  if (/^\/venues\/[a-zA-Z0-9_-]+\/book$/.test(path)) return 'Request Booking · Venueora';
  if (/^\/venues\/[a-zA-Z0-9_-]+$/.test(path)) return 'Venue Details · Venueora';
  if (path === '/my-bookings') return 'My Bookings · Venueora';
  if (/^\/bookings\/[a-zA-Z0-9_-]+$/.test(path)) return 'Booking Details · Venueora';
  if (path === '/host' || path === '/host/') return 'Partner Portal · Venueora';
  if (path === '/host/venues') return 'My Spaces · Venueora Partner';
  if (path === '/host/venues/new') return 'Upload Space · Venueora Partner';
  if (/^\/host\/venues\/[a-zA-Z0-9_-]+\/edit$/.test(path)) return 'Edit Space · Venueora Partner';
  if (path === '/host/bookings') return 'Incoming Bookings · Venueora Partner';
  if (/^\/host\/bookings\/[a-zA-Z0-9_-]+$/.test(path)) return 'Review Booking · Venueora Partner';
  if (path === '/login') return 'Sign In · Venueora';
  if (path === '/register') return 'Create Account · Venueora';
  if (path === '/account') return 'Account Settings · Venueora';
  if (path === '/about') return 'About · Venueora';
  if (path === '/contact') return 'Contact · Venueora';
  if (path === '/faq') return 'FAQ · Venueora';
  if (path === '/admin' || path === '/admin/') return 'Overview · Venueora Admin';
  if (path === '/admin/bookings') return 'Bookings · Venueora Admin';
  if (/^\/admin\/bookings\/[a-zA-Z0-9_-]+$/.test(path)) return 'Review Booking · Venueora Admin';
  if (path === '/admin/venues') return 'Venues · Venueora Admin';
  if (path === '/admin/venues/new') return 'New Venue · Venueora Admin';
  if (/^\/admin\/venues\/[a-zA-Z0-9_-]+\/edit$/.test(path)) return 'Edit Venue · Venueora Admin';
  return 'Page Not Found · Venueora';
}

const NotFoundPage: React.FC = () => (
  <PublicLayout>
    <div className="error-page">
      <div className="error-page__code">404</div>
      <h1>Page not found</h1>
      <p>The page you are looking for may have moved or does not exist in Venueora.</p>
      <div className="error-page__actions">
        <AppLink className="btn btn-primary" to="/">
          Go Home
        </AppLink>
        <AppLink className="btn btn-secondary" to="/venues">
          Explore Venues
        </AppLink>
      </div>
    </div>
  </PublicLayout>
);

const AppRouter: React.FC = () => {
  const { currentPath } = useApp();
  const normalized =
    currentPath.length > 1 && currentPath.endsWith('/') ? currentPath.slice(0, -1) : currentPath;

  useEffect(() => {
    document.title = getPageTitle(normalized);
  }, [normalized]);

  if (normalized === '/') return <HomePage />;
  if (normalized === '/venues') return <ExploreVenuesPage />;
  if (normalized === '/companies') return <CompaniesPage />;

  const companyMatch = normalized.match(/^\/companies\/([a-zA-Z0-9-]+)$/);
  if (companyMatch) return <CompanyStorefrontPage slug={companyMatch[1].toLowerCase()} />;

  if (normalized === '/tour-3d') return <Venue3DTourPage />;

  const tourMatch = normalized.match(/^\/venues\/([a-zA-Z0-9_-]+)\/3d$/);
  if (tourMatch) return <Venue3DTourPage venueId={tourMatch[1]} />;

  const bookMatch = normalized.match(/^\/venues\/([a-zA-Z0-9_-]+)\/book$/);
  if (bookMatch) return <RequestBookingPage venueId={bookMatch[1]} />;

  const venueMatch = normalized.match(/^\/venues\/([a-zA-Z0-9_-]+)$/);
  if (venueMatch) return <VenueDetailPage venueId={venueMatch[1]} />;

  if (normalized === '/my-bookings') return <MyBookingsPage />;

  const bookingMatch = normalized.match(/^\/bookings\/([a-zA-Z0-9_-]+)$/);
  if (bookingMatch) return <BookingDetailPage bookingId={bookingMatch[1]} />;

  if (normalized === '/host') return <PartnerOverviewPage />;
  if (normalized === '/host/venues') return <PartnerVenuesPage />;
  if (normalized === '/host/venues/new') return <PartnerVenueFormPage />;

  const hostVenueEditMatch = normalized.match(/^\/host\/venues\/([a-zA-Z0-9_-]+)\/edit$/);
  if (hostVenueEditMatch) {
    return <PartnerVenueFormPage venueId={hostVenueEditMatch[1]} />;
  }

  if (normalized === '/host/bookings') return <PartnerBookingsPage />;

  const hostBookingMatch = normalized.match(/^\/host\/bookings\/([a-zA-Z0-9_-]+)$/);
  if (hostBookingMatch) {
    return <PartnerBookingDetailPage bookingId={hostBookingMatch[1]} />;
  }

  if (normalized === '/login') return <SignInPage />;
  if (normalized === '/register') return <RegisterPage />;
  if (normalized === '/account') return <AccountPage />;
  if (normalized === '/about') return <AboutPage />;
  if (normalized === '/contact') return <ContactPage />;
  if (normalized === '/faq') return <FaqPage />;

  if (normalized === '/admin') return <AdminOverviewPage />;
  if (normalized === '/admin/bookings') return <AdminBookingsPage />;

  const adminBookingMatch = normalized.match(/^\/admin\/bookings\/([a-zA-Z0-9_-]+)$/);
  if (adminBookingMatch) {
    return <AdminBookingDetailPage bookingId={adminBookingMatch[1]} />;
  }

  if (normalized === '/admin/venues') return <AdminVenuesPage />;
  if (normalized === '/admin/venues/new') return <AdminVenueFormPage />;

  const adminVenueEditMatch = normalized.match(/^\/admin\/venues\/([a-zA-Z0-9_-]+)\/edit$/);
  if (adminVenueEditMatch) {
    return <AdminVenueFormPage venueId={adminVenueEditMatch[1]} />;
  }

  return <NotFoundPage />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
        <ConfirmDialog />
      </AppProvider>
    </ErrorBoundary>
  );
}
