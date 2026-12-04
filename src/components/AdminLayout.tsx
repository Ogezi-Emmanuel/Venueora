import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCog,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppLink } from './AppLink';
import { BrandMark } from './BrandMark';
import { FlashStack } from './FlashStack';

interface AdminLayoutProps {
  title: string;
  subtitle: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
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

  const isOverview = currentPath === '/admin' || currentPath === '/admin/';
  const isBookings = currentPath.startsWith('/admin/bookings');
  const isVenues = currentPath.startsWith('/admin/venues');
  const isAccount = currentPath === '/account';

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className="admin-shell">
        <aside
          className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}
          aria-label="Administrator sidebar"
        >
          <div className="sidebar__head">
            <AppLink className="brand" to="/admin" aria-label="Venueora admin overview">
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

          <p className="sidebar__label">Operations</p>
          <nav aria-label="Admin navigation">
            <ul className="sidebar__nav">
              <li>
                <AppLink
                  className={`sidebar__link ${isOverview ? 'sidebar__link--active' : ''}`}
                  to="/admin"
                >
                  <LayoutDashboard className="icon icon--sm" aria-hidden="true" />
                  <span>Overview</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`sidebar__link ${isBookings ? 'sidebar__link--active' : ''}`}
                  to="/admin/bookings"
                >
                  <CalendarClock className="icon icon--sm" aria-hidden="true" />
                  <span>Bookings</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`sidebar__link ${isVenues ? 'sidebar__link--active' : ''}`}
                  to="/admin/venues"
                >
                  <Building2 className="icon icon--sm" aria-hidden="true" />
                  <span>Venues</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`sidebar__link ${isAccount ? 'sidebar__link--active' : ''}`}
                  to="/account"
                >
                  <UserCog className="icon icon--sm" aria-hidden="true" />
                  <span>Account</span>
                </AppLink>
              </li>
            </ul>
          </nav>

          <p className="sidebar__label">Public site</p>
          <nav aria-label="Public site">
            <ul className="sidebar__nav">
              <li>
                <AppLink className="sidebar__link" to="/venues">
                  <Globe className="icon icon--sm" aria-hidden="true" />
                  <span>Explore Venues</span>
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
              <strong>{currentUser?.fullName || 'Demo Administrator'}</strong>
              <span>{currentUser?.email || 'demo-admin@example.com'}</span>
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
