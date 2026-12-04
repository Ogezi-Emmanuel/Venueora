import React, { useEffect, useState } from 'react';
import { Box, Building2, Plus, Trash2 } from 'lucide-react';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PartnerLayout } from '../components/PartnerLayout';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { useApp } from '../context/AppContext';
import { VenueStatus } from '../types';
import { formatNaira } from '../utils/format';

export const PartnerVenuesPage: React.FC = () => {
  const {
    currentUser,
    authLoading,
    currentSearch,
    venues,
    toggleVenueStatus,
    deleteVenue,
    openConfirm,
    navigate,
  } = useApp();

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
      navigate('/login?next=/host/venues');
    } else if (!authLoading && currentUser && currentUser.role === 'customer') {
      navigate('/host');
    }
  }, [authLoading, currentUser, navigate]);

  if (authLoading || !currentUser) return null;

  if (currentUser.role === 'customer') {
    return (
      <PublicLayout title="Venue Partner setup required">
        <div className="notice notice--warning">
          Complete your <AppLink to="/host">Venue Company onboarding</AppLink> before managing venue
          spaces.
        </div>
      </PublicLayout>
    );
  }

  const applyUrlFilters = (nextQ: string, nextState: string) => {
    const p = new URLSearchParams();
    if (nextQ.trim()) p.set('q', nextQ.trim());
    if (nextState) p.set('state', nextState);
    const qs = p.toString();
    navigate(qs ? `/host/venues?${qs}` : '/host/venues');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyUrlFilters(query, stateFilter);
  };

  const handleReset = () => {
    setQuery('');
    setStateFilter('');
    navigate('/host/venues');
  };

  const myVenues = venues.filter((v) => v.ownerId === currentUser.uid);
  const normalizedQ = query.trim().toLowerCase();
  const filteredVenues = myVenues
    .filter((v) => {
      if (stateFilter && v.status !== (stateFilter as VenueStatus)) return false;
      if (normalizedQ) {
        const hay = `${v.name} ${v.location} ${v.venueType}`.toLowerCase();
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
        ? `Hide “${name}” from public discovery? Existing bookings remain intact.`
        : `Publish “${name}” so organisers can discover and request it?`,
      confirmLabel: isDeactivating ? 'Deactivate' : 'Activate',
      variant: isDeactivating ? 'danger' : 'primary',
      onConfirm: () => toggleVenueStatus(venueId),
    });
  };

  const handleDelete = (venueId: string, name: string) => {
    openConfirm({
      title: 'Delete venue listing',
      message: `Permanently delete “${name}”? This cannot be undone.`,
      confirmLabel: 'Delete venue',
      variant: 'danger',
      onConfirm: () => deleteVenue(venueId),
    });
  };

  const hasFilters = Boolean(query.trim() || stateFilter);

  return (
    <PartnerLayout
      title="My Spaces"
      subtitle={`Manage event spaces published by ${currentUser.companyName || currentUser.fullName}.`}
      headerActions={
        <AppLink className="btn btn-primary btn-sm" to="/host/venues/new">
          <Plus className="icon icon--sm" aria-hidden="true" />
          <span>Upload New Space</span>
        </AppLink>
      }
    >
      <section className="card section">
        <form onSubmit={handleSubmit} className="filters" role="search">
          <div className="form-field">
            <label className="form-label" htmlFor="host-q">
              Search spaces
            </label>
            <input
              className="form-input"
              id="host-q"
              type="search"
              placeholder="Venue name or location"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="host-state">
              Status
            </label>
            <select
              className="form-input form-select"
              id="host-state"
              value={stateFilter}
              onChange={(e) => {
                const val = e.target.value;
                setStateFilter(val);
                applyUrlFilters(query, val);
              }}
            >
              <option value="">All listings</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive drafts</option>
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
        <p className="result-count tabular-nums">
          {filteredVenues.length} {filteredVenues.length === 1 ? 'space' : 'spaces'}
        </p>
      </div>

      {filteredVenues.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <Building2 className="icon" />
          </div>
          <h3>{myVenues.length === 0 ? 'No spaces uploaded yet' : 'No matching spaces'}</h3>
          <p>
            {myVenues.length === 0
              ? 'Upload your first hall, rooftop, studio, or garden so event organisers can book it.'
              : 'Adjust your search text or status filter.'}
          </p>
          <div className="btn-group" style={{ justifyContent: 'center' }}>
            {hasFilters && (
              <button type="button" className="btn btn-secondary" onClick={handleReset}>
                Reset filters
              </button>
            )}
            <AppLink className="btn btn-primary" to="/host/venues/new">
              + Upload New Space
            </AppLink>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Space</th>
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
                        <div className="sample-note">{venue.location}</div>
                      </span>
                    </span>
                  </td>
                  <td>{venue.venueType}</td>
                  <td className="tabular-nums">{venue.capacity} guests</td>
                  <td className="tabular-nums">{formatNaira(venue.basePrice)}</td>
                  <td>
                    <StatusChip status={venue.status} />
                  </td>
                  <td>
                    <div className="table-actions">
                      <AppLink
                        className="btn btn-secondary btn-sm"
                        to={`/host/venues/${venue.id}/edit`}
                      >
                        Edit
                      </AppLink>
                      <AppLink
                        className="btn btn-ghost btn-sm"
                        to={`/venues/${venue.id}/3d`}
                        aria-label={`Open 3D tour for ${venue.name}`}
                      >
                        <Box className="icon icon--sm" aria-hidden="true" />
                        <span>3D</span>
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
                      <button
                        className="btn btn-ghost btn-sm"
                        type="button"
                        aria-label={`Delete ${venue.name}`}
                        onClick={() => handleDelete(venue.id, venue.name)}
                      >
                        <Trash2 className="icon icon--sm" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PartnerLayout>
  );
};
