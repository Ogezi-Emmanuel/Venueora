import React, { useState } from 'react';
import {
  Building2,
  CalendarCheck2,
  Check,
  Clock,
  Copy,
  Edit,
  ExternalLink,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PartnerLayout } from '../components/PartnerLayout';
import { PublicLayout } from '../components/PublicLayout';
import { StatusChip } from '../components/StatusChip';
import { useApp } from '../context/AppContext';
import {
  formatDateShort,
  getCompanyStorefrontUrl,
  slugifyCompanyName,
} from '../utils/format';

export const PartnerOverviewPage: React.FC = () => {
  const {
    currentUser,
    authLoading,
    venues,
    bookings,
    becomeVenueCompany,
    confirmBooking,
    openConfirm,
    signInWithGoogle,
    addFlash,
    navigate,
  } = useApp();

  const [companyName, setCompanyName] = useState(currentUser?.companyName || '');
  const [companySlug, setCompanySlug] = useState(
    currentUser?.companySlug ||
      (currentUser?.companyName ? slugifyCompanyName(currentUser.companyName) : '')
  );
  const [slugEdited, setSlugEdited] = useState(Boolean(currentUser?.companySlug));
  const [companyDescription, setCompanyDescription] = useState(
    currentUser?.companyDescription || ''
  );
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (authLoading) return null;

  if (!currentUser) {
    return (
      <PublicLayout
        title="List your event spaces on Venueora"
        lede="Create a Venue Partner workspace to publish your event spaces, upload custom photos, and manage reservation requests directly."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'List Your Venue' }]}
      >
        <div className="detail-grid">
          <section className="card">
            <h2>Partner with Venueora</h2>
            <p className="section__hint" style={{ marginBottom: '20px' }}>
              Sign in with Google to set up your company profile and publish event halls, studios,
              gardens, or rooftops in minutes.
            </p>
            <div className="btn-group">
              <button
                className="btn btn-primary btn-lg"
                type="button"
                onClick={async () => {
                  const res = await signInWithGoogle();
                  if (res.ok && res.data?.role === 'company') {
                    navigate('/host');
                  }
                }}
              >
                Continue with Google
              </button>
              <AppLink className="btn btn-secondary btn-lg" to="/venues">
                Browse Marketplace
              </AppLink>
            </div>
          </section>

          <aside className="card">
            <h3>What your company gets</h3>
            <ul className="detail-list">
              <li>
                <span className="key">Independent catalog</span>
                <span className="value">Publish &amp; edit your own spaces</span>
              </li>
              <li>
                <span className="key">Photo uploads</span>
                <span className="value">Upload photos directly or paste URLs</span>
              </li>
              <li>
                <span className="key">Booking control</span>
                <span className="value">Approve or decline requests directly</span>
              </li>
              <li>
                <span className="key">Conflict protection</span>
                <span className="value">Automatic overlap checks</span>
              </li>
            </ul>
          </aside>
        </div>
      </PublicLayout>
    );
  }

  // Customer onboarding step -> upgrade account into a Venue Company
  if (currentUser.role === 'customer') {
    const previewSlug =
      companySlug.trim() || slugifyCompanyName(companyName.trim() || 'your-company');

    const handleOnboard = async (e: React.FormEvent) => {
      e.preventDefault();
      setFormError(null);
      setSaving(true);
      const res = await becomeVenueCompany(companyName, companyDescription, companySlug);
      setSaving(false);
      if (!res.ok) {
        setFormError(res.error || 'Could not set up your venue company profile.');
        return;
      }
      navigate('/host/venues/new');
    };

    return (
      <PublicLayout
        title="Register your Venue Company"
        lede="Set your company name so event organisers know who operates your spaces, then upload your first venue."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Venue Partner Onboarding' }]}
      >
        <div className="detail-grid">
          <section className="card">
            <h2>Company profile details</h2>
            <p className="section__hint" style={{ marginBottom: '20px' }}>
              You can continue booking other companies’ spaces anytime from your account while
              managing your own venue portfolio here.
            </p>

            {formError && (
              <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleOnboard} noValidate>
              <div className="form-field">
                <label className="form-label" htmlFor="partner_company_name">
                  Venue company name
                </label>
                <input
                  className="form-input"
                  id="partner_company_name"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Eko Grand Hospitality Ltd."
                  value={companyName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCompanyName(next);
                    if (!slugEdited) {
                      setCompanySlug(next.trim() ? slugifyCompanyName(next) : '');
                    }
                  }}
                  required
                />
                <p className="form-hint">
                  Displayed on your venue cards, detail pages, and booking confirmations.
                </p>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="partner_company_slug">
                  Personalized storefront URL handle
                </label>
                <input
                  className="form-input"
                  id="partner_company_slug"
                  type="text"
                  maxLength={80}
                  placeholder="e.g. eko-grand-hospitality"
                  value={companySlug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setCompanySlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, '-')
                        .replace(/--+/g, '-')
                    );
                  }}
                />
                <p className="form-hint">
                  Your shareable direct booking link:{' '}
                  <code>{getCompanyStorefrontUrl(previewSlug)}</code>
                </p>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="partner_company_desc">
                  Company overview (optional)
                </label>
                <textarea
                  className="form-input form-textarea"
                  id="partner_company_desc"
                  maxLength={400}
                  rows={3}
                  placeholder="Briefly describe the types of events and locations your company specialises in."
                  value={companyDescription}
                  onChange={(e) => setCompanyDescription(e.target.value)}
                />
              </div>

              <div className="form-actions">
                <button className="btn btn-primary btn-lg" type="submit" disabled={saving}>
                  {saving ? 'Activating workspace...' : 'Enable Venue Partner Workspace'}
                </button>
                <AppLink className="btn btn-secondary btn-lg" to="/venues">
                  Cancel
                </AppLink>
              </div>
            </form>
          </section>

          <aside className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <ShieldCheck className="icon icon--sm" style={{ color: 'var(--teal)' }} aria-hidden="true" />
              <h3 style={{ margin: 0 }}>Verified Host Access</h3>
            </div>
            <p className="section__hint">
              Your listings are tied to your Google identity (<strong>{currentUser.email}</strong>).
              Only your team can edit your spaces or confirm incoming requests for them.
            </p>
          </aside>
        </div>
      </PublicLayout>
    );
  }

  const myVenues = venues.filter((v) => v.ownerId === currentUser.uid);
  const incomingBookings = bookings.filter((b) => b.venueOwnerId === currentUser.uid);

  const todayIso = new Date().toISOString().slice(0, 10);
  const sortByDateTime = (a: (typeof incomingBookings)[number], b: (typeof incomingBookings)[number]) =>
    `${a.eventDate}T${a.startTime}`.localeCompare(`${b.eventDate}T${b.startTime}`);

  const pendingIncoming = incomingBookings
    .filter((b) => b.status === 'pending')
    .sort(sortByDateTime);
  const upcomingConfirmed = incomingBookings
    .filter((b) => b.status === 'confirmed' && b.eventDate >= todayIso)
    .sort(sortByDateTime);
  const activeCount = myVenues.filter((v) => v.status === 'active').length;

  const getVenue = (venueId: string) => myVenues.find((v) => v.id === venueId) || venues.find((v) => v.id === venueId);

  const mySlug =
    currentUser.companySlug ||
    slugifyCompanyName(currentUser.companyName || currentUser.fullName);
  const storefrontUrl = getCompanyStorefrontUrl(mySlug);

  const handleCopyStorefront = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(storefrontUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = storefrontUrl;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      addFlash('success', 'Your direct storefront link has been copied.');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      addFlash('info', `Shareable link: ${storefrontUrl}`);
    }
  };

  const handleQuickConfirm = (bookingId: string) => {
    openConfirm({
      title: `Confirm booking #${bookingId}`,
      message: `Confirm booking #${bookingId}? Availability will be checked against confirmed bookings for this space.`,
      confirmLabel: 'Confirm booking',
      variant: 'primary',
      onConfirm: () => confirmBooking(bookingId),
    });
  };

  return (
    <PartnerLayout
      title={currentUser.companyName || `${currentUser.fullName} Workspace`}
      subtitle="Upload your event spaces, keep availability accurate, and confirm or decline incoming requests."
      headerActions={
        <>
          <AppLink className="btn btn-secondary btn-sm" to="/host/bookings?status=pending">
            Pending requests
          </AppLink>
          <AppLink className="btn btn-primary btn-sm" to="/host/venues/new">
            <Plus className="icon icon--sm" aria-hidden="true" />
            <span>Upload Space</span>
          </AppLink>
        </>
      }
    >
      <section className="grid grid--stats section" aria-label="Company summary metrics">
        <div className="stat stat--accent" style={{ '--stagger': 0 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Pending requests</p>
            <span className="stat__icon" aria-hidden="true">
              <Clock className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={pendingIncoming.length} />
          </p>
          <p className="stat__meta">Awaiting your decision</p>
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
          <p className="stat__meta">Confirmed events ahead</p>
        </div>

        <div className="stat stat--teal" style={{ '--stagger': 2 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Active spaces</p>
            <span className="stat__icon" aria-hidden="true">
              <Building2 className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={activeCount} />
          </p>
          <p className="stat__meta">of {myVenues.length} uploaded listings</p>
        </div>

        <div className="stat" style={{ '--stagger': 3 } as React.CSSProperties}>
          <div className="stat__top">
            <p className="stat__label">Total inquiries</p>
            <span className="stat__icon" aria-hidden="true">
              <CalendarCheck2 className="icon icon--sm" />
            </span>
          </div>
          <p className="stat__value tabular-nums">
            <AnimatedNumber value={incomingBookings.length} />
          </p>
          <p className="stat__meta">All bookings for your venues</p>
        </div>
      </section>

      <section className="card section" style={{ padding: '18px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 320px', minWidth: '240px' }}>
            <p className="section__eyebrow" style={{ marginBottom: '4px' }}>
              Your Shareable Company Storefront Link
            </p>
            <p className="section__hint" style={{ marginBottom: '8px' }}>
              Send this direct URL to clients so they can browse and request only your spaces:
            </p>
            <code
              style={{
                display: 'inline-block',
                background: 'var(--canvas)',
                border: '1px solid var(--line)',
                borderRadius: 'var(--radius-xs)',
                padding: '6px 10px',
                fontSize: '0.86rem',
                color: 'var(--deep-blue)',
                wordBreak: 'break-all',
              }}
            >
              {storefrontUrl}
            </code>
          </div>
          <div className="btn-group">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyStorefront}>
              {copied ? (
                <Check className="icon icon--sm" aria-hidden="true" />
              ) : (
                <Copy className="icon icon--sm" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy Direct Link'}</span>
            </button>
            <AppLink className="btn btn-secondary btn-sm" to={`/companies/${mySlug}`}>
              <ExternalLink className="icon icon--sm" aria-hidden="true" />
              <span>View Storefront</span>
            </AppLink>
            <AppLink className="btn btn-ghost btn-sm" to="/account">
              <Edit className="icon icon--sm" aria-hidden="true" />
              <span>Customize Handle</span>
            </AppLink>
          </div>
        </div>
      </section>

      {myVenues.length === 0 && (
        <section className="empty-state section">
          <div className="empty-state__icon" aria-hidden="true">
            <Building2 className="icon" />
          </div>
          <h2>Publish your first venue</h2>
          <p>
            You haven’t uploaded any event spaces yet. Add your first hall, garden, rooftop, or
            studio to start receiving booking requests.
          </p>
          <AppLink className="btn btn-primary btn-lg" to="/host/venues/new">
            <Plus className="icon icon--sm" aria-hidden="true" />
            <span>Upload Your First Space</span>
          </AppLink>
        </section>
      )}

      <section className="card card--flush section">
        <div className="card__head">
          <h2>Incoming pending requests</h2>
          <AppLink className="btn btn-secondary btn-sm" to="/host/bookings?status=pending">
            View all incoming
          </AppLink>
        </div>
        {pendingIncoming.length === 0 ? (
          <div className="card__body">
            <p className="section__hint">
              No pending booking requests for your spaces right now.
            </p>
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Space</th>
                  <th scope="col">Event date</th>
                  <th scope="col">Time</th>
                  <th scope="col">Guests</th>
                  <th scope="col">Event type</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingIncoming.map((booking) => {
                  const venue = getVenue(booking.venueId);
                  return (
                    <tr key={booking.id}>
                      <td>
                        <strong>{booking.customerName}</strong>
                        <div className="sample-note">{booking.customerEmail}</div>
                      </td>
                      <td>
                        <span className="cell-lead">
                          <ImageWithFallback
                            className="media-thumb"
                            src={venue?.imageUrl || ''}
                            alt=""
                          />
                          <AppLink to={`/host/bookings/${booking.id}`}>
                            {venue?.name || `Venue #${booking.venueId}`}
                          </AppLink>
                        </span>
                      </td>
                      <td className="tabular-nums">{formatDateShort(booking.eventDate)}</td>
                      <td className="tabular-nums">
                        {booking.startTime}–{booking.endTime}
                      </td>
                      <td className="tabular-nums">{booking.guestCount}</td>
                      <td>{booking.eventType}</td>
                      <td>
                        <div className="table-actions">
                          <AppLink
                            className="btn btn-secondary btn-sm"
                            to={`/host/bookings/${booking.id}`}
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
          <h2>Upcoming confirmed events</h2>
          <AppLink className="btn btn-secondary btn-sm" to="/host/bookings?status=confirmed">
            View all confirmed
          </AppLink>
        </div>
        {upcomingConfirmed.length === 0 ? (
          <div className="card__body">
            <p className="section__hint">No upcoming confirmed events on your calendar yet.</p>
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Space</th>
                  <th scope="col">Customer</th>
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
                          <AppLink to={`/host/bookings/${booking.id}`}>
                            {venue?.name || `Venue #${booking.venueId}`}
                          </AppLink>
                        </span>
                      </td>
                      <td>{booking.customerName}</td>
                      <td className="tabular-nums">{formatDateShort(booking.eventDate)}</td>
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
    </PartnerLayout>
  );
};
