import React, { useEffect, useMemo, useState } from 'react';
import { SearchX, SlidersHorizontal } from 'lucide-react';
import { VENUE_TYPES } from '../data/seed';
import { useApp } from '../context/AppContext';
import { AppLink } from '../components/AppLink';
import { PublicLayout } from '../components/PublicLayout';
import { VenueCard } from '../components/VenueCard';
import { getVenueCompanySlug } from '../utils/format';

type SortOption = 'name' | 'capacity' | 'price';

export const ExploreVenuesPage: React.FC = () => {
  const { venues, currentSearch, navigate } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const searchParams = useMemo(() => new URLSearchParams(currentSearch), [currentSearch]);

  const [q, setQ] = useState(() => searchParams.get('q') || '');
  const [type, setType] = useState(() => searchParams.get('type') || '');
  const [companySlug, setCompanySlug] = useState(() => searchParams.get('company') || '');
  const [minCap, setMinCap] = useState(() => searchParams.get('min_capacity') || '');
  const [maxPrice, setMaxPrice] = useState(() => searchParams.get('max_price') || '');
  const [sort, setSort] = useState<SortOption>(() => {
    const s = searchParams.get('sort');
    return s === 'capacity' || s === 'price' ? s : 'name';
  });

  useEffect(() => {
    const sp = new URLSearchParams(currentSearch);
    setQ(sp.get('q') || '');
    setType(sp.get('type') || '');
    setCompanySlug(sp.get('company') || '');
    setMinCap(sp.get('min_capacity') || '');
    setMaxPrice(sp.get('max_price') || '');
    const s = sp.get('sort');
    setSort(s === 'capacity' || s === 'price' ? s : 'name');
  }, [currentSearch]);

  const companyOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of venues) {
      if (v.status !== 'active') continue;
      map.set(getVenueCompanySlug(v), v.companyName);
    }
    return Array.from(map.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [venues]);

  const syncUrl = (next: {
    q: string;
    type: string;
    companySlug: string;
    minCap: string;
    maxPrice: string;
    sort: SortOption;
  }) => {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set('q', next.q.trim());
    if (next.type) params.set('type', next.type);
    if (next.companySlug) params.set('company', next.companySlug);
    if (next.minCap.trim()) params.set('min_capacity', next.minCap.trim());
    if (next.maxPrice.trim()) params.set('max_price', next.maxPrice.trim());
    if (next.sort !== 'name') params.set('sort', next.sort);
    const qs = params.toString();
    navigate(qs ? `/venues?${qs}` : '/venues');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    syncUrl({ q, type, companySlug, minCap, maxPrice, sort });
  };

  const handleClear = () => {
    setQ('');
    setType('');
    setCompanySlug('');
    setMinCap('');
    setMaxPrice('');
    setSort('name');
    navigate('/venues');
  };

  const hasActiveFilters = Boolean(
    q.trim() || type || companySlug || minCap.trim() || maxPrice.trim() || sort !== 'name'
  );

  const filteredVenues = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    const minC = minCap.trim() ? Number(minCap) : null;
    const maxP = maxPrice.trim() ? Number(maxPrice) : null;

    const list = venues
      .filter((v) => v.status === 'active')
      .filter((v) => {
        if (
          qLower &&
          !v.name.toLowerCase().includes(qLower) &&
          !v.companyName.toLowerCase().includes(qLower) &&
          !v.location.toLowerCase().includes(qLower) &&
          !v.venueType.toLowerCase().includes(qLower)
        ) {
          return false;
        }
        if (type && v.venueType !== type) return false;
        if (companySlug && getVenueCompanySlug(v) !== companySlug) return false;
        if (minC !== null && !Number.isNaN(minC) && v.capacity < minC) return false;
        if (maxP !== null && !Number.isNaN(maxP) && v.basePrice > maxP) return false;
        return true;
      });

    return list.sort((a, b) => {
      if (sort === 'capacity') return b.capacity - a.capacity;
      if (sort === 'price') return a.basePrice - b.basePrice;
      return a.name.localeCompare(b.name);
    });
  }, [venues, q, type, companySlug, minCap, maxPrice, sort]);

  return (
    <PublicLayout
      title="Explore Venues"
      lede="Browse active event spaces from verified venue companies, filter by capacity or venue type, and submit a reservation request."
    >
      <button
        className="btn btn-secondary filter-toggle-btn"
        type="button"
        aria-expanded={drawerOpen}
        aria-controls="directory-filters"
        onClick={() => setDrawerOpen((prev) => !prev)}
      >
        <SlidersHorizontal className="icon icon--sm" aria-hidden="true" />
        <span>Filters &amp; Sort</span>
      </button>

      <div className="directory-layout">
        <aside
          className={`filter-panel ${drawerOpen ? 'is-open' : ''}`}
          id="directory-filters"
          aria-label="Venue filters"
        >
          <div className="filter-panel__head">
            <h2>Filter venues</h2>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleClear}
                style={{ padding: '4px 8px' }}
              >
                Reset
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} role="search">
            <div className="form-field">
              <label className="form-label" htmlFor="q">
                Space, company, or location
              </label>
              <input
                className="form-input"
                id="q"
                name="q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="e.g. Marina, Eko Grand"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="type">
                Venue type
              </label>
              <select
                className="form-input form-select"
                id="type"
                name="type"
                value={type}
                onChange={(e) => {
                  const val = e.target.value;
                  setType(val);
                  syncUrl({ q, type: val, companySlug, minCap, maxPrice, sort });
                }}
              >
                <option value="">All venue types</option>
                {VENUE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="company">
                Venue company
              </label>
              <select
                className="form-input form-select"
                id="company"
                name="company"
                value={companySlug}
                onChange={(e) => {
                  const val = e.target.value;
                  setCompanySlug(val);
                  syncUrl({ q, type, companySlug: val, minCap, maxPrice, sort });
                }}
              >
                <option value="">All venue companies</option>
                {companyOptions.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="form-hint">
                Or <AppLink to="/companies">browse all company storefronts</AppLink>.
              </p>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="min_capacity">
                Minimum capacity
              </label>
              <input
                className="form-input"
                id="min_capacity"
                name="min_capacity"
                type="number"
                min={1}
                value={minCap}
                onChange={(e) => setMinCap(e.target.value)}
                placeholder="e.g. 150"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="max_price">
                Max base price (₦)
              </label>
              <input
                className="form-input"
                id="max_price"
                name="max_price"
                type="number"
                min={0}
                step={1000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g. 400000"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="sort">
                Sort by
              </label>
              <select
                className="form-input form-select"
                id="sort"
                name="sort"
                value={sort}
                onChange={(e) => {
                  const nextSort = (e.target.value as SortOption) || 'name';
                  setSort(nextSort);
                  syncUrl({ q, type, companySlug, minCap, maxPrice, sort: nextSort });
                }}
              >
                <option value="name">Name (A–Z)</option>
                <option value="capacity">Capacity (largest first)</option>
                <option value="price">Base price (lowest first)</option>
              </select>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary btn-block" type="submit">
                Apply filters
              </button>
            </div>
          </form>
        </aside>

        <section aria-label="Venue results">
          <div className="page__toolbar">
            <p className="result-count tabular-nums">
              {filteredVenues.length} active {filteredVenues.length === 1 ? 'venue' : 'venues'} found
            </p>
            {hasActiveFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear}>
                Clear all filters
              </button>
            )}
          </div>

          {filteredVenues.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon" aria-hidden="true">
                <SearchX className="icon" />
              </div>
              <h2>No matching venues</h2>
              <p>
                No active venues matched your current filters. Try raising your maximum price,
                lowering guest capacity, or clearing filters.
              </p>
              <button type="button" className="btn btn-primary" onClick={handleClear}>
                Show all active venues
              </button>
            </div>
          ) : (
            <div
              className="venue-grid"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}
            >
              {filteredVenues.map((venue, idx) => (
                <VenueCard key={venue.id} venue={venue} index={idx} />
              ))}
            </div>
          )}
        </section>
      </div>
    </PublicLayout>
  );
};
