import React, { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { useApp } from '../context/AppContext';
import { VenueStatus } from '../types';
import { formatNaira } from '../utils/format';

export const AdminVenuesPage: React.FC = () => {
  const { currentUser, authLoading, currentSearch, venues, toggleVenueStatus, openConfirm, navigate } = useApp();

  const params = new URLSearchParams(currentSearch);
  const [query, setQuery] = useState(params.get('q') || '');
  const [stateFilter, setStateFilter] = useState(params.get('state') || '');

  useEffect(() => {
    const p = new URLSearchParams(currentSearch);
    setQuery(p.get('q') || '');
    setStateFilter(p.get('state') || '');
  }, [currentSearch]);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate('/login?next=/admin/venues');
    }
  }, [authLoading, currentUser, navigate]);

  if (authLoading) return null;

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <PublicLayout title="Administrator access required">
        <div className="notice notice--warning">
          Please <AppLink to="/login?next=/admin/venues">sign in as an administrator</AppLink> to
          manage venue listings.
        </div>
      </PublicLayout>
    );
  }

  const applyUrlFilters = (nextQ: string, nextState: string) => {
    const p = new URLSearchParams();
    if (nextQ.trim()) p.set('q', nextQ.trim());
    if (nextState) p.set('state', nextState);
    const qs = p.toString();
    navigate(qs ? `/admin/venues?${qs}` : '/admin/venues');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyUrlFilters(query, stateFilter);
  };

  const handleReset = () => {
    setQuery('');
    setStateFilter('');
    navigate('/admin/venues');
  };

  const normalizedQ = query.trim().toLowerCase();
  const filteredVenues = [...venues]
    .filter((v) => {
      if (stateFilter && v.status !== (stateFilter as VenueStatus)) return false;
      if (normalizedQ) {
        const hay = `${v.name} ${v.companyName} ${v.location} ${v.venueType}`.toLowerCase();
        if (!hay.includes(normalizedQ)) return false;
      }
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const handleToggle = (venueId: string, name: string, status: VenueStatus) => {
    const isDeactivating = status === 'active';
    openConfirm({
      title: isDeactivating ? 'Deactivate venue' : 'Activate venue',
      message: isDeactivating
        ? `Deactivate “${name}”? Historical bookings are preserved.`
        : `Activate “${name}” so it appears in public discovery and can receive new requests?`,
      confirmLabel: isDeactivating ? 'Deactivate' : 'Activate',
      variant: isDeactivating ? 'danger' : 'primary',
      onConfirm: () => toggleVenueStatus(venueId),
    });
  };

  const hasFilters = Boolean(query.trim() || stateFilter);

  return (
    <AdminLayout
      title="Venue listings"
      subtitle="Create, edit, and activate or deactivate venues. Inactive venues are hidden from public discovery and cannot receive new requests."
      headerActions={
        <AppLink className="btn btn-primary btn-sm" to="/admin/venues/new">
          <Plus className="icon icon--sm" aria-hidden="true" />
          <span>New Venue</span>
        </AppLink>
      }
    >
      <section className="card section">
        <form onSubmit={handleSubmit} className="filters" role="search">
          <div className="form-field">
            <label className="form-label" htmlFor="q">
              Search
            </label>
            <input
              className="form-input"
              id="q"
              name="q"
              type="search"
              placeholder="Venue name or location"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="state">
              Status
            </label>
            <select
              className="form-input form-select"
              id="state"
              name="state"
              value={stateFilter}
              onChange={(e) => {
                const val = e.target.value;
                setStateFilter(val);
                applyUrlFilters(query, val);
              }}
            >
              <option value="">All listings</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>
          </div>
          <div className="filters__actions">
            <button className="btn btn-secondary" type="submit">
              Apply
            </button>
            {hasFilters && (
              <button className="btn btn-ghost" type="button" onClick={handleReset}>
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      <div className="page__toolbar">
        <p className="result-count">
          {filteredVenues.length} {filteredVenues.length === 1 ? 'venue' : 'venues'}
        </p>
      </div>

      {filteredVenues.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <Building2 className="icon" />
          </div>
          <h3>No venues match your filters</h3>
          <p>Adjust your search text or status filter, or create a new venue listing.</p>
          <div className="btn-group" style={{ justifyContent: 'center' }}>
            {hasFilters && (
              <button type="button" className="btn btn-secondary" onClick={handleReset}>
                Reset filters
              </button>
            )}
            <AppLink className="btn btn-primary" to="/admin/venues/new">
              + New Venue
            </AppLink>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Venue</th>
                <th scope="col">Type</th>
                <th scope="col">Capacity</th>
                <th scope="col">Base price</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVenues.map((venue) => (
                <tr key={venue.id}>
                  <td>
                    <span className="cell-lead">
                      <ImageWithFallback className="media-thumb" src={venue.imageUrl} alt="" />
                      <span>
                        <AppLink to={`/venues/${venue.id}`}>
                          <strong>{venue.name}</strong>
                        </AppLink>
                        <div className="sample-note">
                          {venue.companyName} · {venue.location}
                        </div>
                      </span>
                    </span>
                  </td>
                  <td>{venue.venueType}</td>
                  <td className="tabular-nums">{venue.capacity} guests</td>
                  <td className="tabular-nums">{formatNaira(venue.basePrice)}</td>
                  <td>
                    <StatusChip status={venue.status} />
                    {venue.isSample && (
                      <div className="sample-note" style={{ marginTop: '4px' }}>
                        Sample listing
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      <AppLink
                        className="btn btn-secondary btn-sm"
                        to={`/admin/venues/${venue.id}/edit`}
                      >
                        Edit
                      </AppLink>
                      <button
                        className={`btn btn-sm ${
                          venue.status === 'active' ? 'btn-danger-soft' : 'btn-primary'
                        }`}
                        type="button"
                        onClick={() => handleToggle(venue.id, venue.name, venue.status)}
                      >
                        {venue.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
};
