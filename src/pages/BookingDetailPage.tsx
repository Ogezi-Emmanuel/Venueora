import React, { useEffect } from 'react';
import { ArrowLeft, CalendarX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateShort, formatDateTime, formatNaira } from '../utils/format';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';

interface BookingDetailPageProps {
  bookingId: string;
}

export const BookingDetailPage: React.FC<BookingDetailPageProps> = ({ bookingId }) => {
  const { currentUser, authLoading, bookings, venues, navigate, openConfirm, cancelOwnBooking } = useApp();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate(`/login?next=/bookings/${bookingId}`);
    }
  }, [authLoading, currentUser, navigate, bookingId]);

  if (authLoading || !currentUser) return null;

  const booking = bookings.find((b) => b.id === bookingId);
  const canView =
    booking &&
    (booking.userId === currentUser.id ||
      booking.venueOwnerId === currentUser.id ||
      currentUser.role === 'admin');

  if (!booking || !canView) {
    return (
      <PublicLayout title="Booking not found">
        <div className="error-page">
          <div className="error-page__code">404</div>
          <h2>Reservation not found</h2>
          <p>We couldn’t find that booking record under your account.</p>
          <div className="error-page__actions">
            <AppLink className="btn btn-primary" to="/my-bookings">
              Back to My Bookings
            </AppLink>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const venue = venues.find((v) => v.id === booking.venueId);

  const handleCancel = () => {
    openConfirm({
      title: 'Cancel pending request',
      message: `Cancel reservation request #${booking.id}? This cannot be undone.`,
      confirmLabel: 'Cancel request',
      variant: 'danger',
      onConfirm: () => cancelOwnBooking(booking.id),
    });
  };

  return (
    <PublicLayout
      title={`Booking #${booking.id}`}
      lede={`${venue?.name || 'Venue'} · ${formatDateShort(booking.eventDate)} · ${booking.startTime}–${booking.endTime}`}
      breadcrumbs={[
        { label: 'Home', to: '/' },
        { label: 'My Bookings', to: '/my-bookings' },
        { label: `Booking #${booking.id}` },
      ]}
    >
      <div className="detail-grid">
        <section>
          <div className="card section">
            <div className="section__head" style={{ marginBottom: '16px' }}>
              <h2>Reservation details</h2>
              <StatusChip status={booking.status} />
            </div>

            <ul className="detail-list">
              <li>
                <span className="key">Reference</span>
                <span className="value tabular-nums">#{booking.id}</span>
              </li>
              <li>
                <span className="key">Event date</span>
                <span className="value tabular-nums">{formatDateShort(booking.eventDate)}</span>
              </li>
              <li>
                <span className="key">Time interval</span>
                <span className="value tabular-nums">
                  {booking.startTime}–{booking.endTime}
                </span>
              </li>
              <li>
                <span className="key">Event type</span>
                <span className="value">{booking.eventType}</span>
              </li>
              <li>
                <span className="key">Expected guests</span>
                <span className="value tabular-nums">{booking.guestCount} guests</span>
              </li>
              <li>
                <span className="key">Date requested</span>
                <span className="value tabular-nums">{formatDateTime(booking.createdAt)}</span>
              </li>
              <li>
                <span className="key">Notes for venue</span>
                <span className="value" style={{ maxWidth: '46ch' }}>
                  {booking.notes || 'None provided'}
                </span>
              </li>
              {booking.decisionNote && (
                <li>
                  <span className="key">Host decision note</span>
                  <span className="value" style={{ maxWidth: '46ch' }}>
                    {booking.decisionNote}
                  </span>
                </li>
              )}
            </ul>

            <div className="form-actions">
              <AppLink className="btn btn-secondary" to="/my-bookings">
                <ArrowLeft className="icon icon--sm" aria-hidden="true" />
                <span>Back to My Bookings</span>
              </AppLink>
              {booking.status === 'pending' && (
                <button className="btn btn-danger-soft" type="button" onClick={handleCancel}>
                  <CalendarX className="icon icon--sm" aria-hidden="true" />
                  <span>Cancel Pending Request</span>
                </button>
              )}
            </div>
          </div>

          <div className="card section">
            <h2 style={{ marginBottom: '16px' }}>Status history</h2>
            <ul className="timeline">
              {booking.history.map((item, idx) => (
                <li key={`${item.timestamp}-${idx}`}>
                  <div className="timeline__label">{item.label}</div>
                  <div className="timeline__time tabular-nums">
                    {formatDateTime(item.timestamp)}
                    {item.actorName ? ` · ${item.actorName}` : ''}
                  </div>
                  {item.note && (
                    <p className="sample-note" style={{ marginTop: '4px' }}>
                      Note: {item.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside>
          {venue && (
            <div className="card section">
              <div className="media-banner section" style={{ marginBottom: '16px' }}>
                <ImageWithFallback src={venue.imageUrl} alt={venue.name} loading="lazy" />
              </div>
              <h2>{venue.name}</h2>
              <ul className="detail-list" style={{ marginBottom: '16px' }}>
                <li>
                  <span className="key">Hosted by</span>
                  <span className="value">{venue.companyName}</span>
                </li>
                <li>
                  <span className="key">Location</span>
                  <span className="value">{venue.location}</span>
                </li>
                <li>
                  <span className="key">Venue type</span>
                  <span className="value">{venue.venueType}</span>
                </li>
                <li>
                  <span className="key">Capacity</span>
                  <span className="value tabular-nums">{venue.capacity} guests</span>
                </li>
                <li>
                  <span className="key">Base price</span>
                  <span className="value tabular-nums">{formatNaira(venue.basePrice)}</span>
                </li>
              </ul>
              <AppLink className="btn btn-secondary btn-block" to={`/venues/${venue.id}`}>
                View venue details
              </AppLink>
            </div>
          )}
        </aside>
      </div>
    </PublicLayout>
  );
};
