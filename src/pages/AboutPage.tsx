import React from 'react';
import { CalendarCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { AppLink } from '../components/AppLink';
import { PublicLayout } from '../components/PublicLayout';

export const AboutPage: React.FC = () => {
  return (
    <PublicLayout
      title="About Venueora"
      lede="A clear, structured way to discover event spaces, review capacity and pricing upfront, and coordinate reservation requests."
      breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About' }]}
    >
      <section className="section">
        <div className="grid grid--3">
          <article className="step-card">
            <span className="step-card__num" aria-hidden="true">
              <Sparkles className="icon icon--sm" />
            </span>
            <h3>Transparent venue details</h3>
            <p className="section__hint">
              Every listing publishes maximum guest capacity, starting price in Naira, street
              location, and included amenities upfront—no hidden rate cards.
            </p>
          </article>

          <article className="step-card">
            <span className="step-card__num" aria-hidden="true">
              <CalendarCheck2 className="icon icon--sm" />
            </span>
            <h3>Conflict-checked scheduling</h3>
            <p className="section__hint">
              Time slots are validated against already-confirmed events before submission and again
              at confirmation, preventing double-booked venues.
            </p>
          </article>

          <article className="step-card">
            <span className="step-card__num" aria-hidden="true">
              <ShieldCheck className="icon icon--sm" />
            </span>
            <h3>Tracked request lifecycle</h3>
            <p className="section__hint">
              Follow every request from Pending through Confirmed, Rejected, or Cancelled with a
              clear timestamped status timeline and administrator decision notes.
            </p>
          </article>
        </div>
      </section>

      <section className="section">
        <div className="card">
          <h2>How Venueora works for organisers and venue companies</h2>
          <p>
            Event organisers often lose days chasing basic availability and capacity information
            over scattered messages. Venueora brings listings published by event venue companies into
            one searchable directory where planners can filter by space type, company, location,
            guest count, and maximum budget.
          </p>
          <p>
            Once a planner submits a date and time window, the request goes directly to the venue
            company’s Partner Portal. Venue operators inspect guest count, event type, and same-day
            confirmed schedules before confirming or declining the request.
          </p>
          <div className="btn-group" style={{ marginTop: '16px' }}>
            <AppLink className="btn btn-primary" to="/venues">
              Explore Venues
            </AppLink>
            <AppLink className="btn btn-secondary" to="/host">
              List Your Venue
            </AppLink>
            <AppLink className="btn btn-secondary" to="/faq">
              Read FAQ
            </AppLink>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
