import React, { useEffect, useMemo } from 'react';
import { Calendar, CalendarX, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BookingStatus } from '../types';
import { formatDateShort, formatDateTime } from '../utils/format';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';

const TABS: Array<{ label: string; value: BookingStatus | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Cancelled', value: 'cancelled' },
];

export const MyBookingsPage: React.FC = () => {
  const {
    currentUser,
    authLoading,
    bookings,
    venues,
    currentSearch,
    navigate,
    openConfirm,
    cancelOwnBooking,
  } = useApp();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate('/login?next=/my-bookings');
    }
  }, [authLoading, currentUser, navigate]);

  const statusFilter = useMemo(() => {
    const sp = new URLSearchParams(currentSearch);
    const val = sp.get('status');
    if (val === 'pending' || val === 'confirmed' || val === 'rejected' || val === 'cancelled') {
      return val;
    }
    return 'all';
  }, [currentSearch]);

  const userBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings
      .filter((b) => b.userId === currentUser.id)
      .sort((a, b) =>
        `${b.eventDate}T${b.startTime}`.localeCompare(`${a.eventDate}T${a.startTime}`)
      );
  }, [bookings, currentUser]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'all') return userBookings;
    return userBookings.filter((b) => b.status === statusFilter);
  }, [userBookings, statusFilter]);

  if (authLoading || !currentUser) return null;

  const totalCount = userBookings.length;
  const pendingCount = userBookings.filter((b) => b.status === 'pending').length;
  const confirmedCount = userBookings.filter((b) => b.status === 'confirmed').length;
  const inactiveCount = userBookings.filter(
    (b) => b.status === 'rejected' || b.status === 'cancelled'
  ).length;

  const handleCancelClick = (bookingId: string) => {
    openConfirm({
      title: 'Cancel pending request',
      message: 'Cancel this pending request? This cannot be undone.',
      confirmLabel: 'Cancel request',
      variant: 'danger',
      onConfirm: () => cancelOwnBooking(bookingId),
    });
  };

  return (
    <PublicLayout
      title={`Welcome back, ${currentUser.fullName}`}
      lede="Keep track of your venue requests and upcoming events."
      headerAction={
        <AppLink className="btn btn-primary" to="/venues">
          <Search className="icon icon--sm" aria-hidden="true" />
          <span>Explore Venues</span>
        </AppLink>
      }
    >
      <section className="grid grid--stats section" aria-label="Booking summary">
        <div className="stat stat--teal">
          <div className="stat__top">
            <p className="stat__label">Total bookings</p>
            <span className="stat__icon" aria-hidden="true">
              <Calendar className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">{totalCount}</p>
          <p className="stat__meta">All submitted requests</p>
        </div>

        <div className="stat stat--accent">
          <div className="stat__top">
            <p className="stat__label">Pending requests</p>
            <span className="stat__icon" aria-hidden="true">
              <Clock className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">{pendingCount}</p>
          <p className="stat__meta">Awaiting host review</p>
        </div>

        <div className="stat stat--confirmed">
          <div className="stat__top">
            <p className="stat__label">Confirmed bookings</p>
            <span className="stat__icon" aria-hidden="true">
              <CheckCircle2 className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">{confirmedCount}</p>
          <p className="stat__meta">Approved reservations</p>
        </div>

        <div className="stat">
          <div className="stat__top">
            <p className="stat__label">Cancelled or rejected</p>
            <span className="stat__icon" aria-hidden="true">
              <XCircle className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">{inactiveCount}</p>
          <p className="stat__meta">Inactive requests</p>
        </div>
      </section>

      <nav className="status-tabs" aria-label="Filter bookings by status">
        {TABS.map((tab) => {
          const active = statusFilter === tab.value;
          const href = tab.value === 'all' ? '/my-bookings' : `/my-bookings?status=${tab.value}`;
          return (
            <AppLink
              key={tab.value}
              className={`status-tab ${active ? 'status-tab--active' : ''}`}
              to={href}
            >
              {tab.label}
            </AppLink>
          );
        })}
      </nav>

      <div className="page__toolbar">
        <p className="result-count tabular-nums">
          {filteredBookings.length} {filteredBookings.length === 1 ? 'booking' : 'bookings'}
        </p>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <CalendarX className="icon" />
          </div>
          <h2>No bookings found</h2>
          <p>
            {statusFilter === 'all'
              ? 'You have not submitted any venue reservation requests yet.'
              : `You don’t have any ${statusFilter} booking requests right now.`}
          </p>
          {statusFilter === 'all' ? (
            <AppLink className="btn btn-primary" to="/venues">
              Explore Venues
            </AppLink>
          ) : (
            <AppLink className="btn btn-secondary" to="/my-bookings">
              View all bookings
            </AppLink>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <caption>Your reservation requests, sorted by upcoming event date.</caption>
            <thead>
              <tr>
                <th scope="col">Venue</th>
                <th scope="col">Event date</th>
                <th scope="col">Time</th>
                <th scope="col">Event type</th>
                <th scope="col">Guests</th>
                <th scope="col">Status</th>
                <th scope="col">Date requested</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking) => {
                const venue = venues.find((v) => v.id === booking.venueId);
                return (
                  <tr key={booking.id}>
                    <td>
                      <div className="cell-lead">
                        <ImageWithFallback
                          src={venue?.imageUrl}
                          alt=""
                          className="media-thumb"
                          isThumb
                        />
                        <div>
                          <AppLink to={`/venues/${booking.venueId}`}>
                            <strong>{venue?.name || `Venue #${booking.venueId}`}</strong>
                          </AppLink>
                          <div className="sample-note">
                            {venue?.companyName ? `${venue.companyName} · ` : ''}
                            {venue?.location || 'Lagos'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="tabular-nums whitespace-nowrap">
                      {formatDateShort(booking.eventDate)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap">
                      {booking.startTime}–{booking.endTime}
                    </td>
                    <td>{booking.eventType}</td>
                    <td className="tabular-nums">{booking.guestCount}</td>
                    <td>
                      <StatusChip status={booking.status} />
                    </td>
                    <td className="tabular-nums whitespace-nowrap">
                      {formatDateTime(booking.createdAt)}
                    </td>
                    <td>
                      <div className="table-actions">
                        <AppLink className="btn btn-secondary btn-sm" to={`/bookings/${booking.id}`}>
                          View Details
                        </AppLink>
                        {booking.status === 'pending' && (
                          <button
                            className="btn btn-danger-soft btn-sm"
                            type="button"
                            onClick={() => handleCancelClick(booking.id)}
                          >
                            Cancel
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
    </PublicLayout>
  );
};
