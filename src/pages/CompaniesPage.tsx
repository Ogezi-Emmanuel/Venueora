import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, ExternalLink, MapPin, Search, SearchX, Users } from 'lucide-react';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { useApp } from '../context/AppContext';
import { formatNaira, getVenueCompanySlug, slugifyCompanyName } from '../utils/format';

export const CompaniesPage: React.FC = () => {
  const { companies, venues, currentUser } = useApp();
  const [search, setSearch] = useState('');

  const activeVenuesByCompany = useMemo(() => {
    const grouped = new Map<string, typeof venues>();
    for (const v of venues) {
      if (v.status !== 'active') continue;
      const slug = getVenueCompanySlug(v);
      const list = grouped.get(slug) || [];
      list.push(v);
      grouped.set(slug, list);
    }
    return grouped;
  }, [venues]);

  const companyCards = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return companies
      .map((company) => {
        const companyVenues = activeVenuesByCompany.get(company.slug) || [];
        const locations = Array.from(
          new Set(
            companyVenues
              .map((v) => v.location.split(',').slice(-1)[0]?.trim() || v.location)
              .filter(Boolean)
          )
        );
        const minPrice =
          companyVenues.length > 0
            ? Math.min(...companyVenues.map((v) => v.basePrice))
            : null;
        const maxCapacity =
          companyVenues.length > 0
            ? Math.max(...companyVenues.map((v) => v.capacity))
            : null;
        return {
          company,
          venues: companyVenues,
          locations,
          minPrice,
          maxCapacity,
          coverImage: companyVenues[0]?.imageUrl || '',
        };
      })
      .filter((entry) => {
        if (entry.venues.length === 0 && entry.company.ownerId !== currentUser?.uid) {
          return false;
        }
        if (!qLower) return true;
        const matchesName = entry.company.companyName.toLowerCase().includes(qLower);
        const matchesDesc = entry.company.description.toLowerCase().includes(qLower);
        const matchesSpace = entry.venues.some(
          (v) =>
            v.name.toLowerCase().includes(qLower) ||
            v.location.toLowerCase().includes(qLower) ||
            v.venueType.toLowerCase().includes(qLower)
        );
        return matchesName || matchesDesc || matchesSpace;
      });
  }, [companies, activeVenuesByCompany, currentUser?.uid, search]);

  const ownSlug =
    currentUser?.role === 'company'
      ? currentUser.companySlug ||
        slugifyCompanyName(currentUser.companyName || currentUser.fullName)
      : null;

  return (
    <PublicLayout
      title="Venue Companies"
      lede="Browse verified event venue operators, inspect each company’s active spaces, and open their direct storefront link."
      breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Venue Companies' }]}
      headerAction={
        ownSlug ? (
          <AppLink className="btn btn-primary" to={`/companies/${ownSlug}`}>
            <ExternalLink className="icon icon--sm" aria-hidden="true" />
            <span>Open My Storefront</span>
          </AppLink>
        ) : (
          <AppLink className="btn btn-primary" to="/host">
            <span>{currentUser?.role === 'admin' ? 'Open Partner Portal' : 'List Your Company'}</span>
          </AppLink>
        )
      }
    >
      <section className="card section" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 280px', maxWidth: '460px', position: 'relative' }}>
            <label className="skip-link" htmlFor="company-directory-search">
              Search venue companies
            </label>
            <Search
              className="icon icon--sm"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-soft)',
                pointerEvents: 'none',
              }}
            />
            <input
              id="company-directory-search"
              className="form-input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company name, space, or city..."
              style={{ paddingLeft: '36px' }}
            />
          </div>

          <p className="result-count tabular-nums">
            {companyCards.length} {companyCards.length === 1 ? 'venue company' : 'venue companies'}
          </p>
        </div>
      </section>

      {companyCards.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <SearchX className="icon" />
          </div>
          <h2>No matching venue companies</h2>
          <p>
            No companies matched “{search}”. Try clearing your search or browse all active spaces in
            the marketplace.
          </p>
          <div className="btn-group" style={{ justifyContent: 'center' }}>
            {search && (
              <button type="button" className="btn btn-primary" onClick={() => setSearch('')}>
                Show all companies
              </button>
            )}
            <AppLink className="btn btn-secondary" to="/venues">
              Explore All Venues
            </AppLink>
          </div>
        </div>
      ) : (
        <div className="venue-grid">
          {companyCards.map(({ company, venues: list, locations, minPrice, maxCapacity, coverImage }, idx) => (
            <article
              key={company.slug}
              className="venue-card"
              style={{ '--stagger': idx } as React.CSSProperties}
            >
              <div className="venue-card__media">
                <AppLink to={`/companies/${company.slug}`} tabIndex={-1} aria-hidden="true">
                  {coverImage ? (
                    <ImageWithFallback src={coverImage} alt={company.companyName} loading="lazy" />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'rgba(255,255,255,0.88)',
                      }}
                    >
                      <Building2 className="icon icon--lg" aria-hidden="true" />
                    </div>
                  )}
                </AppLink>
                <div className="venue-card__badge-row">
                  <span className="venue-card__type tabular-nums">
                    {list.length} active {list.length === 1 ? 'space' : 'spaces'}
                  </span>
                  {company.isSample && <span className="venue-card__sample">Sample company</span>}
                </div>
              </div>

              <div className="venue-card__body">
                <h2 className="venue-card__name">
                  <AppLink to={`/companies/${company.slug}`}>{company.companyName}</AppLink>
                </h2>
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--teal-dark)',
                    fontWeight: 600,
                    marginBottom: '8px',
                    wordBreak: 'break-word',
                  }}
                >
                  /companies/{company.slug}
                </p>
                {locations.length > 0 && (
                  <p className="venue-card__location">
                    <MapPin className="icon icon--sm" aria-hidden="true" />
                    <span>{locations.slice(0, 2).join(' · ')}</span>
                  </p>
                )}
                <p className="venue-card__desc">
                  {company.description ||
                    `Explore ${list.length} active event ${list.length === 1 ? 'space' : 'spaces'} operated by ${company.companyName}.`}
                </p>

                <div className="venue-card__meta">
                  <span className="venue-card__cap tabular-nums">
                    <Users className="icon icon--sm" aria-hidden="true" />
                    <span>
                      {maxCapacity !== null ? `Up to ${maxCapacity} guests` : 'New storefront'}
                    </span>
                  </span>
                  <span className="venue-card__price tabular-nums">
                    {minPrice !== null ? (
                      <>
                        From <strong>{formatNaira(minPrice)}</strong>
                      </>
                    ) : (
                      'Publishing soon'
                    )}
                  </span>
                </div>

                <div className="venue-card__foot" style={{ display: 'flex', gap: '8px' }}>
                  <AppLink
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    to={`/companies/${company.slug}`}
                  >
                    <span>Open Storefront</span>
                    <ArrowRight className="icon icon--sm" aria-hidden="true" />
                  </AppLink>
                  {list.length > 0 && (
                    <AppLink
                      className="btn btn-secondary btn-sm"
                      to={`/venues?company=${encodeURIComponent(company.slug)}`}
                    >
                      Filter Market
                    </AppLink>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </PublicLayout>
  );
};
