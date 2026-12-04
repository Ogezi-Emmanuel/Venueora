import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { useApp } from '../context/AppContext';
import { BookingStatus } from '../types';
import { formatDateShort } from '../utils/format';

export const AdminBookingsPage: React.FC = () => {
  const { currentUser, authLoading, currentSearch, bookings, venues, users, confirmBooking, openConfirm, navigate } =
    useApp();

  const params = new URLSearchParams(currentSearch);
  const [statusFilter, setStatusFilter] = useState<string>(params.get('status') || '');
  const [venueIdFilter, setVenueIdFilter] = useState<string>(params.get('venue_id') || '');
  const [eventDateFilter, setEventDateFilter] = useState<string>(params.get('event_date') || '');

  useEffect(() => {
    const p = new URLSearchParams(currentSearch);
    setStatusFilter(p.get('status') || '');
    setVenueIdFilter(p.get('venue_id') || '');
    setEventDateFilter(p.get('event_date') || '');
  }, [currentSearch]);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate('/login?next=/admin/bookings');
    }
  }, [authLoading, currentUser, navigate]);

  if (authLoading) return null;

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <PublicLayout title="Administrator access required">
        <div className="notice notice--warning">
          Please <AppLink to="/login?next=/admin/bookings">sign in as an administrator</AppLink> to
          manage the booking queue.
        </div>
      </PublicLayout>
    );
  }

  const sortedVenues = [...venues].sort((a, b) => a.name.localeCompare(b.name));

  const applyUrlFilters = (nextStatus: string, nextVenueId: string, nextDate: string) => {
    const q = new URLSearchParams();
    if (nextStatus) q.set('status', nextStatus);
    if (nextVenueId) q.set('venue_id', nextVenueId);
    if (nextDate) q.set('event_date', nextDate);
    const qs = q.toString();
    navigate(qs ? `/admin/bookings?${qs}` : '/admin/bookings');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyUrlFilters(statusFilter, venueIdFilter, eventDateFilter);
  };

  const handleReset = () => {
    setStatusFilter('');
    setVenueIdFilter('');
    setEventDateFilter('');
    navigate('/admin/bookings');
  };

  const filteredBookings = bookings
    .filter((b) => {
      if (statusFilter && b.status !== (statusFilter as BookingStatus)) return false;
      if (venueIdFilter && b.venueId !== venueIdFilter) return false;
      if (eventDateFilter && b.eventDate !== eventDateFilter) return false;
      return true;
    })
    .sort((a, b) => `${a.eventDate}T${a.startTime}`.localeCompare(`${b.eventDate}T${b.startTime}`));

  const getVenue = (venueId: string) => venues.find((v) => v.id === venueId);
  const getUser = (userId: string) => users.find((u) => u.id === userId);

  const handleQuickConfirm = (bookingId: string) => {
    openConfirm({
      title: `Confirm booking #${bookingId}`,
      message: `Confirm booking #${bookingId}? Availability is re-checked against confirmed bookings.`,
      confirmLabel: 'Confirm booking',
      variant: 'primary',
      onConfirm: () => confirmBooking(bookingId),
    });
  };

  const hasFilters = Boolean(statusFilter || venueIdFilter || eventDateFilter);

  return (
    <AdminLayout
      title="Booking queue"
      subtitle="Filter reservation requests, review event details, and confirm or reject pending bookings."
    >
      <section className="card section">
        <form onSubmit={handleSubmit} className="filters">
          <div className="form-field">
            <label className="form-label" htmlFor="status">
              Status
            </label>
            <select
              className="form-input form-select"
              id="status"
              name="status"
              value={statusFilter}
              onChange={(e) => {
                const val = e.target.value;
                setStatusFilter(val);
                applyUrlFilters(val, venueIdFilter, eventDateFilter);
              }}
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="venue_id">
              Venue
            </label>
            <select
              className="form-input form-select"
              id="venue_id"
              name="venue_id"
              value={venueIdFilter}
              onChange={(e) => {
                const val = e.target.value;
                setVenueIdFilter(val);
                applyUrlFilters(statusFilter, val, eventDateFilter);
              }}
            >
              <option value="">All venues</option>
              {sortedVenues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="event_date">
              Event date
            </label>
            <input
              className="form-input"
              id="event_date"
              name="event_date"
              type="date"
              value={eventDateFilter}
              onChange={(e) => setEventDateFilter(e.target.value)}
            />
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
          {filteredBookings.length} {filteredBookings.length === 1 ? 'booking' : 'bookings'}
        </p>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <CalendarClock className="icon" />
          </div>
          <h3>No matching bookings</h3>
          <p>Try clearing one or more filters to view all reservation requests.</p>
          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Ref</th>
                <th scope="col">Customer</th>
                <th scope="col">Venue</th>
                <th scope="col">Event date</th>
                <th scope="col">Time</th>
                <th scope="col">Event type</th>
                <th scope="col">Guests</th>
                <th scope="col">Status</th>
                <th scope="col">Submitted</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking) => {
                const venue = getVenue(booking.venueId);
                const customer = getUser(booking.userId);
                return (
                  <tr key={booking.id}>
                    <td>
                      <strong className="tabular-nums">#{booking.id}</strong>
                    </td>
                    <td>
                      <strong>{customer?.fullName || booking.customerName || 'Customer'}</strong>
                      <div className="sample-note">{customer?.email || booking.customerEmail || ''}</div>
                    </td>
                    <td>
                      <span className="cell-lead">
                        <ImageWithFallback
                          className="media-thumb"
                          src={venue?.imageUrl || ''}
                          alt=""
                        />
                        <span>
                          {venue?.name || `Venue #${booking.venueId}`}
                          <div className="sample-note">{venue?.location || ''}</div>
                        </span>
                      </span>
                    </td>
                    <td>{formatDateShort(booking.eventDate)}</td>
                    <td className="tabular-nums">
                      {booking.startTime}–{booking.endTime}
                    </td>
                    <td>{booking.eventType}</td>
                    <td className="tabular-nums">{booking.guestCount}</td>
                    <td>
                      <StatusChip status={booking.status} />
                    </td>
                    <td>{formatDateShort(booking.createdAt)}</td>
                    <td>
                      <div className="table-actions">
                        <AppLink
                          className="btn btn-secondary btn-sm"
                          to={`/admin/bookings/${booking.id}`}
                        >
                          Review
                        </AppLink>
                        {booking.status === 'pending' && (
                          <button
                            className="btn btn-primary btn-sm"
                            type="button"
                            onClick={() => handleQuickConfirm(booking.id)}
                          >
                            Confirm
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
};
