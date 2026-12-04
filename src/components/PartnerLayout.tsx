import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck2,
  CalendarClock,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCog,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { slugifyCompanyName } from '../utils/format';
import { AppLink } from './AppLink';
import { BrandMark } from './BrandMark';
import { FlashStack } from './FlashStack';

interface PartnerLayoutProps {
  title: string;
  subtitle: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const PartnerLayout: React.FC<PartnerLayoutProps> = ({
  title,
  subtitle,
  headerActions,
  children,
}) => {
  const { currentUser, currentPath, logout } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [currentPath]);

  const isOverview = currentPath === '/host' || currentPath === '/host/';
  const isBookings = currentPath.startsWith('/host/bookings');
  const isVenues = currentPath.startsWith('/host/venues');
  const isAccount = currentPath === '/account';
  const ownSlug =
    currentUser?.companySlug ||
    slugifyCompanyName(currentUser?.companyName || currentUser?.fullName || 'venue-company');

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className="admin-shell">
        <aside
          className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}
          aria-label="Venue Partner sidebar"
        >
          <div className="sidebar__head">
            <AppLink className="brand" to="/host" aria-label="Venueora Partner Portal">
              <BrandMark variant="dark" />
            </AppLink>
            <button
              className="sidebar__close"
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="icon icon--sm" aria-hidden="true" />
            </button>
          </div>

          <p className="sidebar__label">Venue Partner</p>
          <nav aria-label="Partner navigation">
            <ul className="sidebar__nav">
              <li>
                <AppLink
                  className={`sidebar__link ${isOverview ? 'sidebar__link--active' : ''}`}
                  to="/host"
                >
                  <LayoutDashboard className="icon icon--sm" aria-hidden="true" />
                  <span>Overview</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`sidebar__link ${isVenues ? 'sidebar__link--active' : ''}`}
                  to="/host/venues"
                >
                  <Building2 className="icon icon--sm" aria-hidden="true" />
                  <span>My Spaces</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`sidebar__link ${isBookings ? 'sidebar__link--active' : ''}`}
                  to="/host/bookings"
                >
                  <CalendarClock className="icon icon--sm" aria-hidden="true" />
                  <span>Incoming Bookings</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`sidebar__link ${isAccount ? 'sidebar__link--active' : ''}`}
                  to="/account"
                >
                  <UserCog className="icon icon--sm" aria-hidden="true" />
                  <span>Company Profile</span>
                </AppLink>
              </li>
              {currentUser && (
                <li>
                  <AppLink
                    className={`sidebar__link ${currentPath === `/companies/${ownSlug}` ? 'sidebar__link--active' : ''}`}
                    to={`/companies/${ownSlug}`}
                  >
                    <ExternalLink className="icon icon--sm" aria-hidden="true" />
                    <span>Public Storefront</span>
                  </AppLink>
                </li>
              )}
            </ul>
          </nav>

          <p className="sidebar__label">Marketplace</p>
          <nav aria-label="Marketplace navigation">
            <ul className="sidebar__nav">
              <li>
                <AppLink className="sidebar__link" to="/venues">
                  <Globe className="icon icon--sm" aria-hidden="true" />
                  <span>Explore Venues</span>
                </AppLink>
              </li>
              <li>
                <AppLink className="sidebar__link" to="/companies">
                  <Building2 className="icon icon--sm" aria-hidden="true" />
                  <span>Venue Companies</span>
                </AppLink>
              </li>
              <li>
                <AppLink className="sidebar__link" to="/my-bookings">
                  <CalendarCheck2 className="icon icon--sm" aria-hidden="true" />
                  <span>My Booking Requests</span>
                </AppLink>
              </li>
              <li>
                <AppLink className="sidebar__link" to="/tour-3d">
                  <Globe className="icon icon--sm" aria-hidden="true" />
                  <span>3D Venue Tours</span>
                </AppLink>
              </li>
            </ul>
          </nav>

          <div className="sidebar__foot">
            <div className="sidebar__user">
              <strong>{currentUser?.companyName || currentUser?.fullName || 'Venue Partner'}</strong>
              <span>{currentUser?.email || ''}</span>
            </div>
            <button
              className="btn btn-outline-white btn-sm btn-block"
              type="button"
              onClick={logout}
            >
              <LogOut className="icon icon--sm" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        <div className="admin-main">
          <header className="admin-header">
            <div className="admin-header__left">
              <button
                className="admin-menu-btn"
                type="button"
                aria-expanded={sidebarOpen}
                aria-label="Open menu"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="icon icon--sm" aria-hidden="true" />
              </button>
              <div>
                <h1 className="admin-header__title">{title}</h1>
                <p className="admin-header__meta">{subtitle}</p>
              </div>
            </div>
            {headerActions && <div className="btn-group">{headerActions}</div>}
          </header>

          <main id="main-content" className="admin-body" tabIndex={-1}>
            <FlashStack />
            <div key={currentPath} className="route-stage">
              {children}
            </div>
          </main>
        </div>
      </div>
    </>
  );
};
