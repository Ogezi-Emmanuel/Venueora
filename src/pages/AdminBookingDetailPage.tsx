import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { useApp } from '../context/AppContext';
import {
  findConflictingConfirmedSlots,
  formatDateShort,
  formatDateTime,
  formatNaira,
} from '../utils/format';

interface AdminBookingDetailPageProps {
  bookingId: string;
}

export const AdminBookingDetailPage: React.FC<AdminBookingDetailPageProps> = ({ bookingId }) => {
  const {
    currentUser,
    authLoading,
    bookings,
    confirmedSlots,
    venues,
    users,
    confirmBooking,
    rejectBooking,
    adminCancelBooking,
    openConfirm,
    navigate,
  } = useApp();

  const [decisionNote, setDecisionNote] = useState('');

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate(`/login?next=/admin/bookings/${bookingId}`);
    }
  }, [authLoading, currentUser, bookingId, navigate]);

  if (authLoading) return null;

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <PublicLayout title="Administrator access required">
        <div className="notice notice--warning">
          Please{' '}
          <AppLink to={`/login?next=/admin/bookings/${bookingId}`}>
            sign in as an administrator
          </AppLink>{' '}
          to review booking requests.
        </div>
      </PublicLayout>
    );
  }

  const booking = bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return (
      <AdminLayout
        title="Booking not found"
        subtitle="The requested booking reference does not exist."
        headerActions={
          <AppLink className="btn btn-secondary btn-sm" to="/admin/bookings">
            Back to queue
          </AppLink>
        }
      >
        <div className="empty-state">
          <h3>Booking #{bookingId} not found</h3>
          <p>Return to the booking queue to review active requests.</p>
          <AppLink className="btn btn-primary" to="/admin/bookings">
            View booking queue
          </AppLink>
        </div>
      </AdminLayout>
    );
  }

  const venue = venues.find((v) => v.id === booking.venueId);
  const customer = users.find((u) => u.id === booking.userId);

  const conflicts = findConflictingConfirmedSlots(
    confirmedSlots,
    booking.venueId,
    booking.eventDate,
    booking.startTime,
    booking.endTime,
    booking.id
  );

  const sameDateConfirmed = confirmedSlots.filter(
    (b) =>
      b.bookingId !== booking.id &&
      b.venueId === booking.venueId &&
      b.eventDate === booking.eventDate
  );

  const handleConfirm = () => {
    openConfirm({
      title: `Confirm booking #${booking.id}`,
      message: `Confirm booking #${booking.id} for ${venue?.name || 'this venue'} on ${formatDateShort(
        booking.eventDate
      )}?`,
      confirmLabel: 'Confirm booking',
      variant: 'primary',
      onConfirm: () => confirmBooking(booking.id, decisionNote),
    });
  };

  const handleReject = () => {
    openConfirm({
      title: `Reject booking #${booking.id}`,
      message: `Reject booking #${booking.id}? The customer will see the updated status and your decision note.`,
      confirmLabel: 'Reject request',
      variant: 'danger',
      onConfirm: () => rejectBooking(booking.id, decisionNote),
    });
  };

  const handleCancel = () => {
    openConfirm({
      title: `Cancel booking #${booking.id}`,
      message: `Cancel booking #${booking.id}? This releases the confirmed slot.`,
      confirmLabel: 'Cancel booking',
      variant: 'danger',
      onConfirm: () => adminCancelBooking(booking.id, decisionNote),
    });
  };

  return (
    <AdminLayout
      title={`Booking #${booking.id}`}
      subtitle={`${venue?.name || `Venue #${booking.venueId}`} · ${formatDateShort(
        booking.eventDate
      )} (${booking.startTime}–${booking.endTime})`}
      headerActions={
        <AppLink className="btn btn-secondary btn-sm" to="/admin/bookings">
          <ArrowLeft className="icon icon--sm" aria-hidden="true" />
          <span>Back to queue</span>
        </AppLink>
      }
    >
      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <section className="card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '12px',
                flexWrap: 'wrap',
              }}
            >
              <h2 style={{ margin: 0 }}>Reservation details</h2>
              <StatusChip status={booking.status} />
            </div>

            <ul className="detail-list">
              <li>
                <span className="key">Venue</span>
                <span className="value">
                  {venue ? (
                    <AppLink to={`/venues/${venue.id}`}>{venue.name}</AppLink>
                  ) : (
                    `Venue #${booking.venueId}`
                  )}
                </span>
              </li>
              <li>
                <span className="key">Event date</span>
                <span className="value">{formatDateShort(booking.eventDate)}</span>
              </li>
              <li>
                <span className="key">Time slot</span>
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
                <span className="value tabular-nums">
                  {booking.guestCount}
                  {venue ? ` / ${venue.capacity} max` : ''}
                </span>
              </li>
              {venue && (
                <li>
                  <span className="key">Base price</span>
                  <span className="value tabular-nums">{formatNaira(venue.basePrice)}</span>
                </li>
              )}
              <li>
                <span className="key">Submitted</span>
                <span className="value">{formatDateTime(booking.createdAt)}</span>
              </li>
            </ul>

            {booking.notes && (
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
                <h3>Customer notes</h3>
                <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{booking.notes}</p>
              </div>
            )}

            {booking.decisionNote && (
              <div className="notice" style={{ marginTop: '16px' }}>
                <strong>Decision note:</strong> {booking.decisionNote}
              </div>
            )}
          </section>

          {(booking.status === 'pending' || booking.status === 'confirmed') && (
            <section className="card">
              <h2>Operational decision</h2>
              {booking.status === 'pending' && conflicts.length > 0 && (
                <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
                  <span>
                    Schedule conflict detected with confirmed booking #{conflicts[0].bookingId} (
                    {conflicts[0].startTime}–{conflicts[0].endTime}) on{' '}
                    {formatDateShort(booking.eventDate)}. Confirming is blocked unless that booking
                    is cancelled.
                  </span>
                </div>
              )}

              <div className="form-field">
                <label className="form-label" htmlFor="decision_note">
                  Decision note (optional)
                </label>
                <textarea
                  className="form-input form-textarea"
                  id="decision_note"
                  placeholder="Add an operational note or reason visible in the booking timeline..."
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                />
              </div>

              <div className="btn-group">
                {booking.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={conflicts.length > 0}
                      onClick={handleConfirm}
                    >
                      Confirm booking
                    </button>
                    <button type="button" className="btn btn-danger-soft" onClick={handleReject}>
                      Reject request
                    </button>
                  </>
                )}
                {booking.status === 'confirmed' && (
                  <button type="button" className="btn btn-danger-soft" onClick={handleCancel}>
                    Cancel booking
                  </button>
                )}
              </div>
            </section>
          )}

          <section className="card">
            <h2>Status history</h2>
            <ul className="timeline">
              {booking.history.map((entry, idx) => (
                <li key={`${entry.timestamp}-${idx}`}>
                  <div className="timeline__label">{entry.label}</div>
                  <div className="timeline__time">
                    {formatDateTime(entry.timestamp)}
                    {entry.actorName ? ` · ${entry.actorName}` : ''}
                  </div>
                  {entry.note && (
                    <p style={{ marginTop: '4px', fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                      {entry.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <section className="card">
            <h3>Customer</h3>
            <ul className="detail-list">
              <li>
                <span className="key">Name</span>
                <span className="value">{customer?.fullName || booking.customerName || 'Customer'}</span>
              </li>
              <li>
                <span className="key">Email</span>
                <span className="value">{customer?.email || booking.customerEmail || '—'}</span>
              </li>
            </ul>
          </section>

          {venue && (
            <section className="card card--flush">
              <div className="media-banner" style={{ borderRadius: 0, border: 'none' }}>
                <ImageWithFallback src={venue.imageUrl} alt={venue.name} />
              </div>
              <div className="card__body">
                <h3 style={{ marginBottom: '4px' }}>
                  <AppLink to={`/venues/${venue.id}`}>{venue.name}</AppLink>
                </h3>
                <p className="sample-note" style={{ marginBottom: '12px' }}>
                  {venue.location}
                </p>
                <ul className="detail-list">
                  <li>
                    <span className="key">Type</span>
                    <span className="value">{venue.venueType}</span>
                  </li>
                  <li>
                    <span className="key">Capacity</span>
                    <span className="value tabular-nums">{venue.capacity} guests</span>
                  </li>
                  <li>
                    <span className="key">Status</span>
                    <span className="value">
                      <StatusChip status={venue.status} />
                    </span>
                  </li>
                </ul>
              </div>
            </section>
          )}

          <section className="card">
            <h3>Same-day confirmed schedule</h3>
            <p className="section__hint" style={{ marginBottom: '12px' }}>
              Confirmed bookings for this venue on {formatDateShort(booking.eventDate)}:
            </p>
            {sameDateConfirmed.length === 0 ? (
              <p className="sample-note" style={{ margin: 0 }}>
                No other confirmed bookings on this date.
              </p>
            ) : (
              <ul className="detail-list">
                {sameDateConfirmed.map((other) => {
                  const relatedBooking = bookings.find((b) => b.id === other.bookingId);
                  return (
                    <li key={other.bookingId}>
                      <span className="key">
                        <AppLink to={`/admin/bookings/${other.bookingId}`}>
                          #{other.bookingId}
                        </AppLink>{' '}
                        · {relatedBooking?.eventType || 'Confirmed reservation'}
                      </span>
                      <span className="value tabular-nums">
                        {other.startTime}–{other.endTime}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </AdminLayout>
  );
};
