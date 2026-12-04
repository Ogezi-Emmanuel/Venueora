import React, { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { EVENT_TYPES } from '../data/seed';
import { useApp } from '../context/AppContext';
import { EventType } from '../types';
import {
  findConflictingConfirmedSlots,
  formatDateShort,
  formatNaira,
  parseTimeToMinutes,
} from '../utils/format';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';

interface RequestBookingPageProps {
  venueId: string;
}

export const RequestBookingPage: React.FC<RequestBookingPageProps> = ({ venueId }) => {
  const { venues, confirmedSlots, currentUser, authLoading, createBooking, navigate } = useApp();

  const venue = venues.find((v) => v.id === venueId);

  const [eventDate, setEventDate] = useState('2026-12-22');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('14:00');
  const [eventType, setEventType] = useState<EventType>('Conference');
  const [guestCount, setGuestCount] = useState('100');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate(`/login?next=/venues/${venueId}/book`);
    }
  }, [authLoading, currentUser, navigate, venueId]);

  const confirmedOnSelectedDate = useMemo(() => {
    if (!eventDate) return [];
    return confirmedSlots.filter((s) => s.venueId === venueId && s.eventDate === eventDate);
  }, [confirmedSlots, venueId, eventDate]);

  const liveConflicts = useMemo(() => {
    if (!eventDate || !startTime || !endTime) return [];
    return findConflictingConfirmedSlots(confirmedSlots, venueId, eventDate, startTime, endTime);
  }, [confirmedSlots, venueId, eventDate, startTime, endTime]);

  if (authLoading || !currentUser) return null;

  if (!venue) {
    return (
      <PublicLayout title="Venue not found">
        <div className="error-page">
          <div className="error-page__code">404</div>
          <h2>Venue not found</h2>
          <p>The requested venue could not be located.</p>
          <div className="error-page__actions">
            <AppLink className="btn btn-primary" to="/venues">
              Explore Venues
            </AppLink>
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (venue.status !== 'active') {
    return (
      <PublicLayout
        title={`Request ${venue.name}`}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Explore Venues', to: '/venues' },
          { label: venue.name, to: `/venues/${venue.id}` },
          { label: 'Request Booking' },
        ]}
      >
        <div className="card">
          <h2>Venue unavailable</h2>
          <div className="notice notice--warning" style={{ marginBottom: '16px' }}>
            This venue listing is currently <strong>Inactive</strong> and cannot receive new
            reservation requests.
          </div>
          <AppLink className="btn btn-secondary" to="/venues">
            Browse active venues
          </AppLink>
        </div>
      </PublicLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    setFormError('');

    if (!eventDate) {
      nextErrors.eventDate = 'Please select an event date.';
    }
    const sMins = parseTimeToMinutes(startTime);
    const eMins = parseTimeToMinutes(endTime);
    if (Number.isNaN(sMins)) {
      nextErrors.startTime = 'Enter a valid start time.';
    }
    if (Number.isNaN(eMins)) {
      nextErrors.endTime = 'Enter a valid end time.';
    } else if (!Number.isNaN(sMins) && eMins < sMins + 30) {
      nextErrors.endTime = 'End time must be at least 30 minutes after start time.';
    }
    const guests = Number(guestCount);
    if (!guestCount || Number.isNaN(guests) || guests < 1) {
      nextErrors.guestCount = 'Expected guests must be at least 1.';
    } else if (guests > venue.capacity) {
      nextErrors.guestCount = `Maximum allowed for this venue is ${venue.capacity} guests.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    setSubmitting(true);
    const res = await createBooking({
      venueId: venue.id,
      eventDate,
      startTime,
      endTime,
      eventType,
      guestCount: Math.round(guests),
      notes,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || 'Could not submit reservation request.');
      return;
    }

    if (res.data) {
      navigate(`/bookings/${res.data.id}`);
    } else {
      navigate('/my-bookings');
    }
  };

  return (
    <PublicLayout
      title={`Request ${venue.name}`}
      lede={`Hosted by ${venue.companyName} · ${venue.location} · ${venue.venueType} · Maximum capacity ${venue.capacity} guests`}
      breadcrumbs={[
        { label: 'Home', to: '/' },
        { label: 'Explore Venues', to: '/venues' },
        { label: venue.name, to: `/venues/${venue.id}` },
        { label: 'Request Booking' },
      ]}
    >
      <div className="detail-grid">
        <section className="card">
          <h2>Reservation request details</h2>
          <div className="notice section" style={{ marginTop: '12px' }}>
            Your request is saved as <strong>Pending</strong>. <strong>{venue.companyName}</strong>{' '}
            reviews availability for this space and date before confirming your booking.
          </div>

          {formError && (
            <div className="alert alert--danger section" role="alert">
              <span>{formError}</span>
            </div>
          )}

          {liveConflicts.length > 0 && (
            <div className="notice notice--warning section" role="status">
              Heads up: There is already a confirmed booking on {formatDateShort(eventDate)} from{' '}
              <strong className="tabular-nums">
                {liveConflicts[0].startTime}–{liveConflicts[0].endTime}
              </strong>
              . Choose an adjacent or non-overlapping interval.
            </div>
          )}

          {confirmedOnSelectedDate.length > 0 && liveConflicts.length === 0 && (
            <div className="notice section">
              Confirmed slots on {formatDateShort(eventDate)}:{' '}
              {confirmedOnSelectedDate.map((c, i) => (
                <span key={c.bookingId} className="tabular-nums">
                  {i > 0 ? ', ' : ''}
                  <strong>
                    {c.startTime}–{c.endTime}
                  </strong>
                </span>
              ))}
              . Your selected time does not overlap.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className={`form-field ${errors.eventDate ? 'form-field--error' : ''}`}>
              <label className="form-label" htmlFor="event_date">
                Event date
              </label>
              <input
                className="form-input"
                id="event_date"
                name="event_date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
              <p className="form-hint">Start and end times below apply to this single event date.</p>
              {errors.eventDate && <p className="form-error">{errors.eventDate}</p>}
            </div>

            <div className="form-row">
              <div className={`form-field ${errors.startTime ? 'form-field--error' : ''}`}>
                <label className="form-label" htmlFor="start_time">
                  Start time
                </label>
                <input
                  className="form-input"
                  id="start_time"
                  name="start_time"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                <p className="form-hint">24-hour venue local time (e.g. 10:00).</p>
                {errors.startTime && <p className="form-error">{errors.startTime}</p>}
              </div>

              <div className={`form-field ${errors.endTime ? 'form-field--error' : ''}`}>
                <label className="form-label" htmlFor="end_time">
                  End time
                </label>
                <input
                  className="form-input"
                  id="end_time"
                  name="end_time"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
                <p className="form-hint">Must be at least 30 minutes after start time.</p>
                {errors.endTime && <p className="form-error">{errors.endTime}</p>}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="event_type">
                Event type
              </label>
              <select
                className="form-input form-select"
                id="event_type"
                name="event_type"
                required
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>

            <div className={`form-field ${errors.guestCount ? 'form-field--error' : ''}`}>
              <label className="form-label" htmlFor="guest_count">
                Expected guests
              </label>
              <input
                className="form-input"
                id="guest_count"
                name="guest_count"
                type="number"
                min={1}
                max={venue.capacity}
                required
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
              />
              <p className="form-hint">Maximum allowed for this venue is {venue.capacity} guests.</p>
              {errors.guestCount && <p className="form-error">{errors.guestCount}</p>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="notes">
                Notes for the venue (optional)
              </label>
              <textarea
                className="form-input form-textarea"
                id="notes"
                name="notes"
                maxLength={1000}
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share setup preferences, accessibility requirements, or event context."
              />
            </div>

            <div className="form-actions">
              <button className="btn btn-primary btn-lg" type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Booking Request'}
              </button>
              <AppLink className="btn btn-secondary" to={`/venues/${venue.id}`}>
                Back to venue
              </AppLink>
            </div>
          </form>
        </section>

        <aside>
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

            {venue.amenities.length > 0 && (
              <>
                <h3>Amenities</h3>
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
              </>
            )}
          </div>
        </aside>
      </div>
    </PublicLayout>
  );
};
