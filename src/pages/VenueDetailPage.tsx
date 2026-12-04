import React, { useEffect, useMemo } from 'react';
import { Box, Building2, CalendarPlus, Check, Edit } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatDateShort,
  formatNaira,
  getVenueCompanySlug,
  getVenueGalleryImages,
} from '../utils/format';
import { applyVenueSocialMeta } from '../utils/seo';
import { AppLink } from '../components/AppLink';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { VenueGallery } from '../components/VenueGallery';

interface VenueDetailPageProps {
  venueId: string;
}

export const VenueDetailPage: React.FC<VenueDetailPageProps> = ({ venueId }) => {
  const { venues, confirmedSlots: allConfirmedSlots, currentUser } = useApp();

  const venue = venues.find((v) => v.id === venueId);

  useEffect(() => {
    if (!venue) return;
    return applyVenueSocialMeta(venue);
  }, [venue]);

  const confirmedSlots = useMemo(
    () =>
      allConfirmedSlots
        .filter((s) => s.venueId === venueId)
        .sort((a, b) =>
          `${a.eventDate}T${a.startTime}`.localeCompare(`${b.eventDate}T${b.startTime}`)
        ),
    [allConfirmedSlots, venueId]
  );

  if (!venue) {
    return (
      <PublicLayout title="Venue not found">
        <div className="error-page">
          <div className="error-page__code">404</div>
          <h2>We couldn’t find that venue</h2>
          <p>The venue listing you requested does not exist or may have been removed.</p>
          <div className="error-page__actions">
            <AppLink className="btn btn-primary" to="/venues">
              Explore Venues
            </AppLink>
            <AppLink className="btn btn-secondary" to="/">
              Back to Home
            </AppLink>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const companySlug = getVenueCompanySlug(venue);

  return (
    <PublicLayout
      title={venue.name}
      lede={`Hosted by ${venue.companyName} · ${venue.location} · ${venue.venueType} · Up to ${venue.capacity} guests`}
      headerAction={
        <AppLink className="btn btn-secondary" to={`/venues/${venue.id}/3d`}>
          <Box className="icon icon--sm" aria-hidden="true" />
          <span>Explore in 3D</span>
        </AppLink>
      }
      breadcrumbs={[
        { label: 'Home', to: '/' },
        { label: 'Explore Venues', to: '/venues' },
        { label: venue.name },
      ]}
    >
      <div className="detail-grid">
        <section>
          <VenueGallery images={getVenueGalleryImages(venue)} venueName={venue.name} />

          <div className="card section">
            <div className="section__head" style={{ marginBottom: '16px' }}>
              <h2>About this venue</h2>
              <div className="btn-group">
                <StatusChip status={venue.status} />
                {venue.isSample && <StatusChip status="sample" />}
              </div>
            </div>
            <p>{venue.description}</p>

            <hr />

            <h3>Included amenities</h3>
            {venue.amenities.length > 0 ? (
              <ul className="amenity-list">
                {venue.amenities.map((amenity) => (
                  <li key={amenity}>
                    <Check
                      className="icon icon--sm"
                      style={{ color: 'var(--confirmed)' }}
                      aria-hidden="true"
                    />
                    <span>{amenity}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="section__hint">No amenities listed for this space.</p>
            )}
          </div>

          <div className="card section">
            <h2>Confirmed bookings for this venue</h2>
            <p className="section__hint" style={{ marginBottom: '16px' }}>
              Upcoming confirmed intervals are shown below so you can avoid conflicting times.
              Customer identities remain private.
            </p>

            {confirmedSlots.length === 0 ? (
              <div className="notice">
                No confirmed bookings on record yet—all valid time slots are currently open for
                request.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <caption>
                    Confirmed slots are unavailable. Adjacent intervals (e.g. 10:00–12:00 and
                    12:00–14:00) are allowed.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Event date</th>
                      <th scope="col">Time interval</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {confirmedSlots.map((slot) => (
                      <tr key={slot.bookingId}>
                        <td className="tabular-nums">{formatDateShort(slot.eventDate)}</td>
                        <td className="tabular-nums">
                          {slot.startTime}–{slot.endTime}
                        </td>
                        <td>
                          <StatusChip status="confirmed" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <aside>
          <div className="card section">
            <h2>Booking summary</h2>
            <ul className="detail-list" style={{ marginBottom: '18px' }}>
              <li>
                <span className="key">Hosted by</span>
                <span className="value">
                  <AppLink to={`/companies/${companySlug}`}>{venue.companyName}</AppLink>
                </span>
              </li>
              <li>
                <span className="key">Base price</span>
                <span className="value tabular-nums">{formatNaira(venue.basePrice)}</span>
              </li>
              <li>
                <span className="key">Maximum capacity</span>
                <span className="value tabular-nums">{venue.capacity} guests</span>
              </li>
              <li>
                <span className="key">Venue type</span>
                <span className="value">{venue.venueType}</span>
              </li>
              <li>
                <span className="key">Location</span>
                <span className="value">{venue.location}</span>
              </li>
              <li>
                <span className="key">Listing status</span>
                <span className="value">{venue.status === 'active' ? 'Active' : 'Inactive'}</span>
              </li>
            </ul>

            {venue.status !== 'active' ? (
              <div className="notice notice--warning" style={{ marginBottom: '16px' }}>
                This venue is currently <strong>Inactive</strong> and cannot receive new reservation
                requests.
              </div>
            ) : (
              <div className="notice" style={{ marginBottom: '16px' }}>
                Your reservation is <strong>not confirmed</strong> when you submit a request—it
                remains <strong>Pending</strong> until <strong>{venue.companyName}</strong> reviews
                and approves availability.
              </div>
            )}

            <div className="form-actions" style={{ marginTop: 0 }}>
              <AppLink className="btn btn-secondary btn-block" to={`/venues/${venue.id}/3d`}>
                <Box className="icon icon--sm" aria-hidden="true" />
                <span>Launch 3D Venue Tour</span>
              </AppLink>
              <AppLink className="btn btn-ghost btn-block" to={`/companies/${companySlug}`}>
                <Building2 className="icon icon--sm" aria-hidden="true" />
                <span>More from {venue.companyName}</span>
              </AppLink>

              {venue.status === 'active' && (
                <>
                  {!currentUser ? (
                    <>
                      <AppLink
                        className="btn btn-primary btn-block btn-lg"
                        to={`/login?next=/venues/${venue.id}/book`}
                      >
                        Sign In to Request
                      </AppLink>
                      <AppLink className="btn btn-secondary btn-block" to="/register">
                        Create Account
                      </AppLink>
                    </>
                  ) : currentUser.uid === venue.ownerId ? (
                    <AppLink
                      className="btn btn-primary btn-block"
                      to={
                        currentUser.role === 'admin'
                          ? `/admin/venues/${venue.id}/edit`
                          : `/host/venues/${venue.id}/edit`
                      }
                    >
                      <Edit className="icon icon--sm" aria-hidden="true" />
                      <span>Manage Your Listing</span>
                    </AppLink>
                  ) : (
                    <AppLink
                      className="btn btn-primary btn-block btn-lg"
                      to={`/venues/${venue.id}/book`}
                    >
                      <CalendarPlus className="icon icon--sm" aria-hidden="true" />
                      <span>Request Reservation</span>
                    </AppLink>
                  )}
                </>
              )}

              {currentUser?.role === 'admin' && currentUser.uid !== venue.ownerId && (
                <AppLink
                  className="btn btn-secondary btn-block"
                  to={`/admin/venues/${venue.id}/edit`}
                >
                  <Edit className="icon icon--sm" aria-hidden="true" />
                  <span>Manage in Admin</span>
                </AppLink>
              )}

              {currentUser &&
                currentUser.uid === venue.ownerId &&
                venue.status !== 'active' && (
                  <AppLink
                    className="btn btn-secondary btn-block"
                    to={
                      currentUser.role === 'admin'
                        ? `/admin/venues/${venue.id}/edit`
                        : `/host/venues/${venue.id}/edit`
                    }
                  >
                    <Edit className="icon icon--sm" aria-hidden="true" />
                    <span>Edit &amp; Activate Listing</span>
                  </AppLink>
                )}
            </div>
          </div>
        </aside>
      </div>
    </PublicLayout>
  );
};
