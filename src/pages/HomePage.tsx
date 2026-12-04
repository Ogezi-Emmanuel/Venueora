import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  CalendarCheck2,
  ChevronDown,
  Compass,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FEATURED_VENUE_IDS, HERO_VENUE_IMAGE, VENUE_TYPES } from '../data/seed';
import { useApp } from '../context/AppContext';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { VenueCard } from '../components/VenueCard';

export const HomePage: React.FC = () => {
  const { venues, currentUser, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [venueType, setVenueType] = useState('');
  const [minCap, setMinCap] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const activeVenues = useMemo(
    () => venues.filter((v) => v.status === 'active'),
    [venues]
  );

  const featuredVenues = useMemo(() => {
    const byId = FEATURED_VENUE_IDS.map((id) => activeVenues.find((v) => v.id === id)).filter(
      (v): v is NonNullable<typeof v> => Boolean(v)
    );
    if (byId.length >= 3) return byId.slice(0, 3);
    const remaining = activeVenues.filter((v) => !byId.some((f) => f.id === v.id));
    return [...byId, ...remaining].slice(0, 3);
  }, [activeVenues]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (venueType) params.set('type', venueType);
    if (minCap.trim()) params.set('min_capacity', minCap.trim());
    if (maxPrice.trim()) params.set('max_price', maxPrice.trim());
    const qs = params.toString();
    navigate(qs ? `/venues?${qs}` : '/venues');
  };

  return (
    <PublicLayout>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero__media" aria-hidden="true">
          <ImageWithFallback src={HERO_VENUE_IMAGE} alt="" loading="eager" />
        </div>
        <div className="hero__content">
          <p className="hero__eyebrow">
            <Sparkles className="icon icon--sm" aria-hidden="true" />
            <span>Venueora · Multi-Company Venue Marketplace</span>
          </p>
          <h1 className="hero__title" id="hero-heading">
            Find the perfect venue for your next unforgettable event.
          </h1>
          <p className="hero__lede">
            Discover event spaces published directly by leading venue companies, tour rooms in
            interactive 3D, and book verified dates—or publish your own spaces to accept bookings.
          </p>
          <div className="hero__actions">
            <AppLink className="btn btn-white btn-lg" to="/venues">
              <Search className="icon icon--sm" aria-hidden="true" />
              <span>Explore Venues</span>
            </AppLink>
            <AppLink className="btn btn-outline-white btn-lg" to="/host">
              <span>{currentUser?.role === 'company' ? 'Partner Portal' : 'List Your Venue'}</span>
            </AppLink>
            <AppLink className="btn btn-outline-white btn-lg" to="/tour-3d">
              <Box className="icon icon--sm" aria-hidden="true" />
              <span>Explore in 3D</span>
            </AppLink>
          </div>
          <div className="hero__stats">
            <div className="hero__stat">
              <strong className="tabular-nums">
                <AnimatedNumber value={activeVenues.length} />
              </strong>
              <span>Active venues</span>
            </div>
            <div className="hero__stat">
              <strong className="tabular-nums">
                <AnimatedNumber
                  value={new Set(activeVenues.map((v) => v.companyName)).size}
                />
              </strong>
              <span>Venue companies</span>
            </div>
            <div className="hero__stat">
              <strong>Verified</strong>
              <span>Conflict-free confirmations</span>
            </div>
          </div>
        </div>
      </section>

      <section className="hero-search" aria-label="Quick venue search">
        <form onSubmit={handleQuickSearch} className="hero-search__form" role="search">
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="hero-q">
              Venue name or location
            </label>
            <input
              className="form-input"
              id="hero-q"
              name="q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Lagos, Harbourview, Victoria Island"
            />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="hero-type">
              Venue type
            </label>
            <select
              className="form-input form-select"
              id="hero-type"
              name="type"
              value={venueType}
              onChange={(e) => setVenueType(e.target.value)}
            >
              <option value="">All venue types</option>
              {VENUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="hero-cap">
              Min guests
            </label>
            <input
              className="form-input"
              id="hero-cap"
              name="min_capacity"
              type="number"
              min={1}
              value={minCap}
              onChange={(e) => setMinCap(e.target.value)}
              placeholder="e.g. 100"
            />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="hero-price">
              Max price (₦)
            </label>
            <input
              className="form-input"
              id="hero-price"
              name="max_price"
              type="number"
              min={0}
              step={1000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="e.g. 500000"
            />
          </div>
          <button className="btn btn-primary btn-lg" type="submit">
            <Search className="icon icon--sm" aria-hidden="true" />
            <span>Search</span>
          </button>
        </form>
      </section>

      <section className="section--lg" aria-labelledby="featured-heading">
        <div className="section__head">
          <div>
            <p className="section__eyebrow">Curated spaces</p>
            <h2 id="featured-heading">Featured venues</h2>
          </div>
          <div className="btn-group">
            <AppLink className="btn btn-ghost btn-sm" to="/companies">
              <span>Browse Companies</span>
            </AppLink>
            <AppLink className="btn btn-secondary btn-sm" to="/venues">
              <span>View all venues</span>
              <ArrowRight className="icon icon--sm" aria-hidden="true" />
            </AppLink>
          </div>
        </div>

        <div className="venue-grid">
          {featuredVenues.map((venue, idx) => (
            <VenueCard key={venue.id} venue={venue} index={idx} />
          ))}
        </div>
      </section>

      <section id="how-it-works" className="section--lg" aria-labelledby="how-heading">
        <div className="section__head">
          <div>
            <p className="section__eyebrow">Simple reservation workflow</p>
            <h2 id="how-heading">How it works</h2>
          </div>
          <AppLink className="btn btn-secondary btn-sm" to="/venues">
            Explore Venues
          </AppLink>
        </div>
        <div className="grid grid--3">
          <div className="step-card">
            <span className="step-card__num" aria-hidden="true">
              1
            </span>
            <h3>Discover a Venue</h3>
            <p>
              Explore available venue listings by type, location, capacity, and base price, and
              compare amenities side by side.
            </p>
          </div>
          <div className="step-card">
            <span className="step-card__num" aria-hidden="true">
              2
            </span>
            <h3>Request a Reservation</h3>
            <p>
              Select your preferred event date, start and end time, guest count, and event type to
              submit your booking request.
            </p>
          </div>
          <div className="step-card">
            <span className="step-card__num" aria-hidden="true">
              3
            </span>
            <h3>Receive Confirmation</h3>
            <p>
              Your request remains <strong>Pending</strong> until the venue company reviews
              availability and confirms it—submitting a request does not immediately reserve the
              slot.
            </p>
          </div>
        </div>
      </section>

      <section className="section--lg" aria-labelledby="benefits-heading">
        <div className="section__head">
          <div>
            <p className="section__eyebrow">Built for clarity</p>
            <h2 id="benefits-heading">Why organizers choose Venueora</h2>
          </div>
        </div>
        <div className="grid grid--3">
          <div className="benefit-card">
            <span className="benefit-card__icon" aria-hidden="true">
              <Compass className="icon" />
            </span>
            <div>
              <h3>Discover suitable venues</h3>
              <p className="section__hint">
                Filter active spaces by venue category, guest capacity, and base pricing.
              </p>
            </div>
          </div>
          <div className="benefit-card">
            <span className="benefit-card__icon" aria-hidden="true">
              <Layers className="icon" />
            </span>
            <div>
              <h3>Compare venue details</h3>
              <p className="section__hint">
                Review amenities, maximum capacity, and already-confirmed time slots upfront.
              </p>
            </div>
          </div>
          <div className="benefit-card">
            <span className="benefit-card__icon" aria-hidden="true">
              <CalendarCheck2 className="icon" />
            </span>
            <div>
              <h3>Simplify reservation requests</h3>
              <p className="section__hint">
                Submit structured event details in minutes without back-and-forth guesswork.
              </p>
            </div>
          </div>
          <div className="benefit-card">
            <span className="benefit-card__icon" aria-hidden="true">
              <Activity className="icon" />
            </span>
            <div>
              <h3>Track booking status</h3>
              <p className="section__hint">
                Follow every request from Pending through Confirmed, Rejected, or Cancelled.
              </p>
            </div>
          </div>
          <div className="benefit-card">
            <span className="benefit-card__icon" aria-hidden="true">
              <ShieldCheck className="icon" />
            </span>
            <div>
              <h3>Manage event reservations</h3>
              <p className="section__hint">
                Conflict checks prevent overlapping confirmed bookings on the same date.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-band section--lg" aria-labelledby="trust-heading">
        <div>
          <p className="section__eyebrow">For event venue companies</p>
          <h2 id="trust-heading">Operate a venue or hospitality group? List your spaces on Venueora.</h2>
          <p className="section__hint">
            Publish your halls, rooftops, gardens, or studios with custom photos, transparent base
            pricing, and direct booking confirmation controls.
          </p>
        </div>
        <div className="btn-group">
          <AppLink className="btn btn-primary" to="/host">
            {currentUser?.role === 'company' ? 'Open Partner Portal' : 'List Your Venue'}
          </AppLink>
          <AppLink className="btn btn-secondary" to="/about">
            Read booking rules
          </AppLink>
        </div>
      </section>

      <section className="section--lg" aria-labelledby="faq-preview-heading">
        <div className="section__head">
          <div>
            <p className="section__eyebrow">Common questions</p>
            <h2 id="faq-preview-heading">Frequently asked questions</h2>
          </div>
          <AppLink className="btn btn-secondary btn-sm" to="/faq">
            View all FAQs
          </AppLink>
        </div>
        <div className="faq">
          <details className="faq__item" open>
            <summary>
              How do I find a venue?
              <ChevronDown className="icon icon--sm" aria-hidden="true" />
            </summary>
            <p>
              Visit <AppLink to="/venues">Explore Venues</AppLink> and filter active listings by
              name, location, venue type, minimum capacity, or maximum base price.
            </p>
          </details>
          <details className="faq__item">
            <summary>
              Is my booking confirmed immediately?
              <ChevronDown className="icon icon--sm" aria-hidden="true" />
            </summary>
            <p>
              No. Every submitted booking starts as <strong>Pending</strong>. An administrator must
              review and confirm your request after verifying there are no overlapping confirmed
              bookings.
            </p>
          </details>
          <details className="faq__item">
            <summary>
              Can I cancel a booking request?
              <ChevronDown className="icon icon--sm" aria-hidden="true" />
            </summary>
            <p>
              Yes, you can cancel your own booking while its status is <strong>Pending</strong>.
              Once confirmed, only an administrator can cancel a reservation.
            </p>
          </details>
          <details className="faq__item">
            <summary>
              How do I check my booking status?
              <ChevronDown className="icon icon--sm" aria-hidden="true" />
            </summary>
            <p>
              Sign in and open <AppLink to="/my-bookings">My Bookings</AppLink> to see all of your
              requests, current status badges, and full status history.
            </p>
          </details>
        </div>
      </section>

      <section className="cta-band section" aria-labelledby="cta-heading">
        <div>
          <h2 id="cta-heading">Book a venue or list your company’s spaces</h2>
          <p>
            Event organisers can request verified spaces while venue companies manage their
            listings and incoming bookings in one marketplace.
          </p>
        </div>
        <div className="cta-band__actions">
          {currentUser ? (
            <>
              <AppLink className="btn btn-white btn-lg" to="/venues">
                Explore Venues
              </AppLink>
              <AppLink
                className="btn btn-outline-white btn-lg"
                to={
                  currentUser.role === 'admin'
                    ? '/admin'
                    : currentUser.role === 'company'
                    ? '/host'
                    : '/my-bookings'
                }
              >
                {currentUser.role === 'admin'
                  ? 'Open Admin Console'
                  : currentUser.role === 'company'
                  ? 'Open Partner Portal'
                  : 'My Bookings'}
              </AppLink>
            </>
          ) : (
            <>
              <AppLink className="btn btn-white btn-lg" to="/register">
                Create Account
              </AppLink>
              <AppLink className="btn btn-outline-white btn-lg" to="/host">
                List Your Venue
              </AppLink>
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
