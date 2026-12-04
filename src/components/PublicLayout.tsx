import React, { useEffect, useState } from 'react';
import { Menu, User as UserIcon, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppLink } from './AppLink';
import { BrandMark } from './BrandMark';
import { FlashStack } from './FlashStack';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PublicLayoutProps {
  title?: string;
  lede?: React.ReactNode;
  headerAction?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  title,
  lede,
  headerAction,
  breadcrumbs,
  children,
}) => {
  const { currentUser, currentPath, logout } = useApp();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [currentPath]);

  const isActive = (path: string, startsWith = false) => {
    if (startsWith) return currentPath.startsWith(path);
    return currentPath === path;
  };

  const partnerNavLabel =
    currentUser?.role === 'company' ? 'Partner Portal' : 'List Your Venue';

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="topbar">
        <div className="topbar__inner">
          <AppLink className="brand" to="/" aria-label="Venueora home">
            <BrandMark variant="light" />
          </AppLink>

          <button
            className="nav-toggle"
            type="button"
            aria-expanded={navOpen}
            aria-controls="primary-navigation"
            onClick={() => setNavOpen((prev) => !prev)}
          >
            {navOpen ? (
              <X className="icon icon--sm" aria-hidden="true" />
            ) : (
              <Menu className="icon icon--sm" aria-hidden="true" />
            )}
            <span>{navOpen ? 'Close' : 'Menu'}</span>
          </button>

          <nav
            className={`nav ${navOpen ? 'is-open' : ''}`}
            id="primary-navigation"
            aria-label="Primary"
          >
            <ul className="nav__list">
              <li>
                <AppLink
                  className={`nav__link ${isActive('/') ? 'nav__link--active' : ''}`}
                  to="/"
                >
                  Home
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`nav__link ${isActive('/venues', true) && !currentPath.endsWith('/3d') ? 'nav__link--active' : ''}`}
                  to="/venues"
                >
                  Explore Venues
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`nav__link ${isActive('/companies', true) ? 'nav__link--active' : ''}`}
                  to="/companies"
                >
                  Companies
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`nav__link ${currentPath === '/tour-3d' || currentPath.endsWith('/3d') ? 'nav__link--active' : ''}`}
                  to="/tour-3d"
                >
                  3D Tours
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`nav__link ${isActive('/host', true) ? 'nav__link--active' : ''}`}
                  to="/host"
                >
                  {partnerNavLabel}
                </AppLink>
              </li>
              <li>
                <AppLink
                  className={`nav__link ${isActive('/faq') ? 'nav__link--active' : ''}`}
                  to="/faq"
                >
                  FAQ
                </AppLink>
              </li>

              {currentUser && (
                <>
                  <li>
                    <AppLink
                      className={`nav__link ${
                        isActive('/my-bookings') || isActive('/bookings', true)
                          ? 'nav__link--active'
                          : ''
                      }`}
                      to="/my-bookings"
                    >
                      My Bookings
                    </AppLink>
                  </li>
                  {currentUser.role === 'admin' && (
                    <li>
                      <AppLink
                        className={`nav__link ${isActive('/admin', true) ? 'nav__link--active' : ''}`}
                        to="/admin"
                      >
                        Admin Console
                      </AppLink>
                    </li>
                  )}
                  <li>
                    <AppLink
                      className={`nav__link ${isActive('/account') ? 'nav__link--active' : ''}`}
                      to="/account"
                    >
                      Account
                    </AppLink>
                  </li>
                </>
              )}
            </ul>

            <div className="nav__actions">
              {currentUser ? (
                <>
                  <span className="nav__user">
                    <UserIcon className="icon icon--sm" aria-hidden="true" />
                    <span>{currentUser.fullName}</span>
                  </span>
                  <button className="btn btn-secondary btn-sm" type="button" onClick={logout}>
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <AppLink className="btn btn-ghost btn-sm" to="/login">
                    Sign In
                  </AppLink>
                  <AppLink className="btn btn-primary btn-sm" to="/register">
                    Create Account
                  </AppLink>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main id="main-content" className="page" tabIndex={-1}>
        {title && (
          <div className="page__header">
            <div className="container">
              {breadcrumbs && breadcrumbs.length > 0 && (
                <nav className="breadcrumbs" aria-label="Breadcrumb">
                  {breadcrumbs.map((crumb, idx) => (
                    <React.Fragment key={crumb.label}>
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      {crumb.to ? (
                        <AppLink to={crumb.to}>{crumb.label}</AppLink>
                      ) : (
                        <span aria-current="page">{crumb.label}</span>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
              )}
              <h1 className="page__title">{title}</h1>
              {headerAction ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  {lede && <p className="page__lede">{lede}</p>}
                  {headerAction}
                </div>
              ) : (
                lede && <p className="page__lede">{lede}</p>
              )}
            </div>
          </div>
        )}

        <div className="container page__body">
          <FlashStack />
          <div key={currentPath} className="route-stage">
            {children}
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="site-footer__inner">
            <div className="site-footer__brand">
              <AppLink className="brand" to="/" aria-label="Venueora home">
                <BrandMark variant="light" />
              </AppLink>
              <p className="site-footer__note">
                Find the perfect space or list your venue with confidence. Event venue companies
                publish spaces directly while organisers browse, tour in 3D, and book seamlessly.
              </p>
            </div>
            <nav className="site-footer__nav" aria-label="Footer">
              <AppLink to="/venues">Explore Venues</AppLink>
              <AppLink to="/companies">Venue Companies</AppLink>
              <AppLink to="/host">List Your Venue</AppLink>
              <AppLink to="/about">About</AppLink>
              <AppLink to="/contact">Contact</AppLink>
              <AppLink to="/faq">FAQ</AppLink>
              {!currentUser ? (
                <>
                  <AppLink to="/login">Sign In</AppLink>
                  <AppLink to="/register">Create Account</AppLink>
                </>
              ) : (
                <>
                  <AppLink to="/my-bookings">My Bookings</AppLink>
                  {currentUser.role === 'admin' && <AppLink to="/admin">Admin Console</AppLink>}
                </>
              )}
            </nav>
          </div>
          <div className="site-footer__bottom">
            <span>© Venueora Event Venue Marketplace &amp; Reservation Platform.</span>
            <span>Multi-Company Venue Discovery &amp; Booking</span>
          </div>
        </div>
      </footer>
    </>
  );
};
