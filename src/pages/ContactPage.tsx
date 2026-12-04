import React, { useState } from 'react';
import { Clock, Mail, MapPin } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useApp } from '../context/AppContext';

export const ContactPage: React.FC = () => {
  const { addFlash, currentUser } = useApp();
  const [name, setName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2 || !email.trim().includes('@') || message.trim().length < 10) {
      setError('Please complete your name, a valid email address, and a brief message.');
      return;
    }
    setSubmitted(true);
    addFlash('success', 'Thank you for reaching out. Your inquiry has been logged for follow-up.');
    setSubject('');
    setMessage('');
  };

  return (
    <PublicLayout
      title="Contact Venueora"
      lede="Have a question about listing a venue, coordinating a large event, or checking a reservation request?"
      breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
    >
      <div className="detail-grid">
        <section className="card">
          <h2 style={{ marginBottom: '4px' }}>Send us a message</h2>
          <p className="section__hint" style={{ marginBottom: '20px' }}>
            Our venue operations desk responds to inquiries within one business day.
          </p>

          {error && (
            <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
              <span>{error}</span>
            </div>
          )}

          {submitted && (
            <div className="notice" style={{ marginBottom: '16px' }}>
              We received your inquiry and will follow up at <strong>{email}</strong>.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-field">
                <label className="form-label" htmlFor="contact_name">
                  Full name
                </label>
                <input
                  className="form-input"
                  id="contact_name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="contact_email">
                  Email address
                </label>
                <input
                  className="form-input"
                  id="contact_email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="contact_subject">
                Subject (optional)
              </label>
              <input
                className="form-input"
                id="contact_subject"
                type="text"
                placeholder="e.g. Custom AV setup or venue partnership"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="contact_message">
                Message
              </label>
              <textarea
                className="form-input form-textarea"
                id="contact_message"
                placeholder="Tell us about your event date, venue of interest, or question..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit">
                Send message
              </button>
            </div>
          </form>
        </section>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <section className="card">
            <h3>Operations desk</h3>
            <ul className="detail-list">
              <li>
                <span className="key" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Mail className="icon icon--sm" aria-hidden="true" /> Email
                </span>
                <span className="value">operations@venueora.example</span>
              </li>
              <li>
                <span className="key" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin className="icon icon--sm" aria-hidden="true" /> Location
                </span>
                <span className="value">Victoria Island, Lagos</span>
              </li>
              <li>
                <span className="key" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Clock className="icon icon--sm" aria-hidden="true" /> Hours
                </span>
                <span className="value">Mon–Sat, 08:30–18:00</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </PublicLayout>
  );
};
