import React, { useEffect } from 'react';
import { Building2, CalendarCheck2, Clock, Plus, Users } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { useApp } from '../context/AppContext';
import { formatDateShort } from '../utils/format';

export const AdminOverviewPage: React.FC = () => {
  const { currentUser, authLoading, bookings, venues, users, confirmBooking, openConfirm, navigate } = useApp();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate('/login?next=/admin');
    }
  }, [authLoading, currentUser, navigate]);

  if (authLoading) return null;

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <PublicLayout title="Administrator access required">
        <div className="notice notice--warning">
          Please <AppLink to="/login?next=/admin">sign in with an administrator account</AppLink> to
          view the operations console.
        </div>
      </PublicLayout>
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const sortByDateTime = (a: (typeof bookings)[number], b: (typeof bookings)[number]) =>
    `${a.eventDate}T${a.startTime}`.localeCompare(`${b.eventDate}T${b.startTime}`);

  const pendingBookings = bookings.filter((b) => b.status === 'pending').sort(sortByDateTime);
  const upcomingConfirmed = bookings
    .filter((b) => b.status === 'confirmed' && b.eventDate >= todayIso)
    .sort(sortByDateTime);

  const activeVenuesCount = venues.filter((v) => v.status === 'active').length;
  const accountCount = users.filter((u) => u.role === 'customer' || u.role === 'company').length;
  const companyCount = users.filter((u) => u.role === 'company').length;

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

  return (
    <AdminLayout
      title={`Good morning, ${currentUser.fullName}`}
      subtitle="Manage your venue listings and keep track of reservation activity."
      headerActions={
        <>
          <AppLink className="btn btn-secondary btn-sm" to="/admin/bookings?status=pending">
            Pending queue
          </AppLink>
          <AppLink className="btn btn-primary btn-sm" to="/admin/venues/new">
            <Plus className="icon icon--sm" aria-hidden="true" />
            <span>New Venue</span>
          </AppLink>
        </>
      }
    >
      <section className="grid grid--stats section" aria-label="Summary metrics">
        <div className="stat stat--accent" style={{ '--stagger': 0 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Pending requests</p>
            <span className="stat__icon" aria-hidden="true">
              <Clock className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={pendingBookings.length} />
          </p>
          <p className="stat__meta">Awaiting confirmation or rejection</p>
        </div>

        <div className="stat stat--confirmed" style={{ '--stagger': 1 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Upcoming confirmed</p>
            <span className="stat__icon" aria-hidden="true">
              <CalendarCheck2 className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={upcomingConfirmed.length} />
          </p>
          <p className="stat__meta">Confirmed events from today onwards</p>
        </div>

        <div className="stat stat--teal" style={{ '--stagger': 2 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Active venues</p>
            <span className="stat__icon" aria-hidden="true">
              <Building2 className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={activeVenuesCount} />
          </p>
          <p className="stat__meta">of {venues.length} total listings</p>
        </div>

        <div className="stat" style={{ '--stagger': 3 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Marketplace accounts</p>
            <span className="stat__icon" aria-hidden="true">
              <Users className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={accountCount} />
          </p>
          <p className="stat__meta">{companyCount} venue partner companies</p>
        </div>
      </section>

      <section className="card card--flush section">
        <div className="card__head">
          <h2>Pending booking requests</h2>
          <AppLink className="btn btn-secondary btn-sm" to="/admin/bookings?status=pending">
            View all pending
          </AppLink>
        </div>
        {pendingBookings.length === 0 ? (
          <div className="card__body">
            <p className="section__hint">There are no pending booking requests awaiting review.</p>
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Venue</th>
                  <th scope="col">Event date</th>
                  <th scope="col">Time</th>
                  <th scope="col">Guests</th>
                  <th scope="col">Event type</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingBookings.map((booking) => {
                  const venue = getVenue(booking.venueId);
                  const customer = getUser(booking.userId);
                  return (
                    <tr key={booking.id}>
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
                          <AppLink to={`/admin/bookings/${booking.id}`}>
                            {venue?.name || `Venue #${booking.venueId}`}
                          </AppLink>
                        </span>
                      </td>
                      <td>{formatDateShort(booking.eventDate)}</td>
                      <td className="tabular-nums">
                        {booking.startTime}–{booking.endTime}
                      </td>
                      <td className="tabular-nums">{booking.guestCount}</td>
                      <td>{booking.eventType}</td>
                      <td>{formatDateShort(booking.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <AppLink
                            className="btn btn-secondary btn-sm"
                            to={`/admin/bookings/${booking.id}`}
                          >
                            Review
                          </AppLink>
                          <button
                            className="btn btn-primary btn-sm"
                            type="button"
                            onClick={() => handleQuickConfirm(booking.id)}
                          >
                            Confirm
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card card--flush section">
        <div className="card__head">
          <h2>Upcoming confirmed bookings</h2>
          <AppLink className="btn btn-secondary btn-sm" to="/admin/bookings?status=confirmed">
            View all confirmed
          </AppLink>
        </div>
        {upcomingConfirmed.length === 0 ? (
          <div className="card__body">
            <p className="section__hint">No upcoming confirmed bookings scheduled.</p>
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Venue</th>
                  <th scope="col">Event date</th>
                  <th scope="col">Time</th>
                  <th scope="col">Guests</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {upcomingConfirmed.map((booking) => {
                  const venue = getVenue(booking.venueId);
                  return (
                    <tr key={booking.id}>
                      <td>
                        <span className="cell-lead">
                          <ImageWithFallback
                            className="media-thumb"
                            src={venue?.imageUrl || ''}
                            alt=""
                          />
                          <AppLink to={`/admin/bookings/${booking.id}`}>
                            {venue?.name || `Venue #${booking.venueId}`}
                          </AppLink>
                        </span>
                      </td>
                      <td>{formatDateShort(booking.eventDate)}</td>
                      <td className="tabular-nums">
                        {booking.startTime}–{booking.endTime}
                      </td>
                      <td className="tabular-nums">{booking.guestCount}</td>
                      <td>
                        <StatusChip status={booking.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
};
