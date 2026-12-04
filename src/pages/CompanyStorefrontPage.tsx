import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Edit,
  Plus,
  SearchX,
  Share2,
} from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppLink } from '../components/AppLink';
import { PublicLayout } from '../components/PublicLayout';
import { VenueCard } from '../components/VenueCard';
import { useApp } from '../context/AppContext';
import { VENUE_TYPES } from '../data/seed';
import {
  formatNaira,
  getCompanyStorefrontUrl,
  getVenueCompanySlug,
} from '../utils/format';

interface CompanyStorefrontPageProps {
  slug: string;
}

export const CompanyStorefrontPage: React.FC<CompanyStorefrontPageProps> = ({ slug }) => {
  const { companies, venues, currentUser, addFlash } = useApp();
  const [search, setSearch] = useState('');
  const [venueType, setVenueType] = useState('');
  const [copied, setCopied] = useState(false);

  const companyVenues = useMemo(
    () => venues.filter((v) => v.status === 'active' && getVenueCompanySlug(v) === slug),
    [venues, slug]
  );

  const company = useMemo(() => {
    const found = companies.find((c) => c.slug === slug);
    if (found) return found;
    if (companyVenues.length > 0) {
      const first = companyVenues[0];
      return {
        slug,
        ownerId: first.ownerId,
        companyName: first.companyName,
        description: '',
        isSample: Boolean(first.isSample),
        createdAt: first.createdAt,
      };
    }
    return null;
  }, [companies, companyVenues, slug]);

  const filteredVenues = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return companyVenues.filter((v) => {
      if (venueType && v.venueType !== venueType) return false;
      if (
        qLower &&
        !v.name.toLowerCase().includes(qLower) &&
        !v.location.toLowerCase().includes(qLower) &&
        !v.venueType.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [companyVenues, search, venueType]);

  if (!company) {
    return (
      <PublicLayout
        title="Company storefront not found"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Venue Companies', to: '/companies' },
          { label: 'Not Found' },
        ]}
      >
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <Building2 className="icon" />
          </div>
          <h2>We couldn’t find that venue company</h2>
          <p>
            The storefront link <code>/companies/{slug}</code> does not match an active venue company
            on Venueora.
          </p>
          <div className="btn-group" style={{ justifyContent: 'center' }}>
            <AppLink className="btn btn-primary" to="/companies">
              Browse Venue Companies
            </AppLink>
            <AppLink className="btn btn-secondary" to="/venues">
              Explore All Venues
            </AppLink>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const isOwner = Boolean(
    currentUser && currentUser.uid === company.ownerId && !company.isSample
  );
  const storefrontUrl = getCompanyStorefrontUrl(company.slug);
  const maxCapacity =
    companyVenues.length > 0 ? Math.max(...companyVenues.map((v) => v.capacity)) : 0;
  const startingPrice =
    companyVenues.length > 0 ? Math.min(...companyVenues.map((v) => v.basePrice)) : null;
  const categoriesCovered = new Set(companyVenues.map((v) => v.venueType)).size;

  const handleCopyUrl = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(storefrontUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = storefrontUrl;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      addFlash('success', 'Direct company storefront link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      addFlash('info', `Copy this link to share: ${storefrontUrl}`);
    }
  };

  return (
    <PublicLayout
      title={company.companyName}
      lede={
        company.description ||
        `Browse and request available event spaces operated by ${company.companyName}.`
      }
      breadcrumbs={[
        { label: 'Home', to: '/' },
        { label: 'Venue Companies', to: '/companies' },
        { label: company.companyName },
      ]}
      headerAction={
        <div className="btn-group">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyUrl}>
            {copied ? (
              <Check className="icon icon--sm" aria-hidden="true" />
            ) : (
              <Share2 className="icon icon--sm" aria-hidden="true" />
            )}
            <span>{copied ? 'Link Copied' : 'Share Storefront Link'}</span>
          </button>
          {isOwner && (
            <AppLink className="btn btn-secondary btn-sm" to="/host/venues/new">
              <Plus className="icon icon--sm" aria-hidden="true" />
              <span>Upload Space</span>
            </AppLink>
          )}
        </div>
      }
    >
      <section className="card section" style={{ padding: '18px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ minWidth: '240px', flex: '1 1 320px' }}>
            <p className="section__eyebrow" style={{ marginBottom: '4px' }}>
              Direct Booking Storefront{company.isSample ? ' · Sample Partner' : ''}
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <code
                style={{
                  background: 'var(--canvas)',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--radius-xs)',
                  padding: '6px 10px',
                  fontSize: '0.85rem',
                  color: 'var(--deep-blue)',
                  wordBreak: 'break-all',
                }}
              >
                {storefrontUrl}
              </code>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCopyUrl}
              >
                {copied ? (
                  <Check className="icon icon--sm" aria-hidden="true" />
                ) : (
                  <Copy className="icon icon--sm" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {isOwner && (
            <div className="btn-group">
              <AppLink className="btn btn-secondary btn-sm" to="/account">
                <Edit className="icon icon--sm" aria-hidden="true" />
                <span>Customize URL &amp; Bio</span>
              </AppLink>
              <AppLink className="btn btn-secondary btn-sm" to="/host">
                <span>Partner Portal</span>
              </AppLink>
            </div>
          )}
        </div>
      </section>

      <section className="grid grid--stats section" aria-label="Company highlights">
        <div className="stat stat--teal">
          <div className="stat__top">
            <p className="stat__label">Active spaces</p>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={companyVenues.length} />
          </p>
          <p className="stat__meta">Available for request</p>
        </div>

        <div className="stat">
          <div className="stat__top">
            <p className="stat__label">Largest capacity</p>
          </div>
          <p className="stat__value tabular-nums">
            {maxCapacity > 0 ? <AnimatedNumber value={maxCapacity} /> : '—'}
          </p>
          <p className="stat__meta">{maxCapacity > 0 ? 'Max guests supported' : 'No spaces yet'}</p>
        </div>

        <div className="stat">
          <div className="stat__top">
            <p className="stat__label">Starting rate</p>
          </div>
          <p className="stat__value tabular-nums" style={{ fontSize: '1.45rem' }}>
            {startingPrice !== null ? formatNaira(startingPrice) : '—'}
          </p>
          <p className="stat__meta">Lowest base price</p>
        </div>

        <div className="stat">
          <div className="stat__top">
            <p className="stat__label">Venue types</p>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={categoriesCovered} />
          </p>
          <p className="stat__meta">Categories offered</p>
        </div>
      </section>

      {companyVenues.length > 0 && (
        <section className="card section" style={{ padding: '16px 20px' }}>
          <div className="filters">
            <div className="form-field">
              <label className="form-label" htmlFor="storefront-search">
                Search {company.companyName} spaces
              </label>
              <input
                id="storefront-search"
                className="form-input"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by space name or street..."
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="storefront-type">
                Venue type
              </label>
              <select
                id="storefront-type"
                className="form-input form-select"
                value={venueType}
                onChange={(e) => setVenueType(e.target.value)}
              >
                <option value="">All venue types</option>
                {VENUE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            {(search || venueType) && (
              <div className="filters__actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearch('');
                    setVenueType('');
                  }}
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {companyVenues.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <Building2 className="icon" />
          </div>
          <h2>No active spaces published yet</h2>
          <p>
            {isOwner
              ? 'Your direct storefront URL is live! Publish your first venue so event organisers visiting this link can explore and submit reservation requests.'
              : `${company.companyName} has not published any active spaces on this storefront yet.`}
          </p>
          <div className="btn-group" style={{ justifyContent: 'center' }}>
            {isOwner ? (
              <AppLink className="btn btn-primary" to="/host/venues/new">
                <Plus className="icon icon--sm" aria-hidden="true" />
                <span>Upload First Space</span>
              </AppLink>
            ) : (
              <AppLink className="btn btn-primary" to="/venues">
                Explore All Venues
              </AppLink>
            )}
            <AppLink className="btn btn-secondary" to="/companies">
              Browse Other Companies
            </AppLink>
          </div>
        </div>
      ) : filteredVenues.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <SearchX className="icon" />
          </div>
          <h2>No spaces matched your filter</h2>
          <p>Try clearing the search or venue type filter to see all spaces by {company.companyName}.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSearch('');
              setVenueType('');
            }}
          >
            Show all {companyVenues.length} spaces
          </button>
        </div>
      ) : (
        <section aria-label={`Spaces operated by ${company.companyName}`}>
          <div className="page__toolbar">
            <p className="result-count tabular-nums">
              Showing {filteredVenues.length} of {companyVenues.length}{' '}
              {companyVenues.length === 1 ? 'space' : 'spaces'}
            </p>
            <AppLink className="btn btn-ghost btn-sm" to="/venues">
              Browse full marketplace
            </AppLink>
          </div>
          <div className="venue-grid">
            {filteredVenues.map((venue, idx) => (
              <VenueCard key={venue.id} venue={venue} index={idx} />
            ))}
          </div>
        </section>
      )}
    </PublicLayout>
  );
};
