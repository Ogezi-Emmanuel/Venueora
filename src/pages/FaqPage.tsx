import React from 'react';
import { ChevronDown } from 'lucide-react';
import { AppLink } from '../components/AppLink';
import { PublicLayout } from '../components/PublicLayout';

const FAQ_ITEMS = [
  {
    q: 'How do booking requests and confirmations work?',
    a: 'When you submit a booking request on a venue page, it enters the venue operator’s queue with a Pending status. The venue company verifies operational readiness and confirms or declines the request. You can track live updates in My Bookings.',
  },
  {
    q: 'Can my event venue company list our own spaces on Venueora?',
    a: 'Yes. Click List Your Venue in the navigation bar, sign in with Google, enter your company name, and upload your halls, gardens, studios, or rooftops along with photos, capacity, pricing, and amenities.',
  },
  {
    q: 'How does Venueora prevent double-booking?',
    a: 'Every booking request is checked against already-confirmed bookings on that venue and date—both before you submit and again when the venue host confirms. Adjacent slots such as 10:00–12:00 and 12:00–14:00 are allowed without overlap.',
  },
  {
    q: 'Can I cancel a booking request after submitting it?',
    a: 'Yes. While a booking request is still Pending, you can cancel it directly from My Bookings or the booking detail page. Once confirmed, contact the venue host if your schedule changes.',
  },
  {
    q: 'Are listed prices final or starting base rates?',
    a: 'Displayed prices represent each venue’s standard base starting rate in Naira (₦). Special production setups, extended hours, or custom catering needs can be noted in your booking request for host review.',
  },
  {
    q: 'What happens if a venue is set to Inactive?',
    a: 'Inactive venues are hidden from public discovery and cannot accept new booking requests, while all historical booking records remain preserved for reference.',
  },
];

export const FaqPage: React.FC = () => {
  return (
    <PublicLayout
      title="Frequently Asked Questions"
      lede="Answers to common questions about discovering venues, availability checks, and managing reservations."
      breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]}
    >
      <section className="section" style={{ maxWidth: '820px' }}>
        <div className="faq">
          {FAQ_ITEMS.map((item, idx) => (
            <details key={item.q} className="faq__item" open={idx === 0}>
              <summary>
                <span>{item.q}</span>
                <ChevronDown className="icon icon--sm" aria-hidden="true" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <div>
          <h2>Still have questions?</h2>
          <p>Browse available spaces or contact our operations desk for tailored assistance.</p>
        </div>
        <div className="cta-band__actions">
          <AppLink className="btn btn-white" to="/venues">
            Explore Venues
          </AppLink>
          <AppLink className="btn btn-outline-white" to="/contact">
            Contact Us
          </AppLink>
        </div>
      </section>
    </PublicLayout>
  );
};
