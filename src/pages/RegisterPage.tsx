import React, { useEffect, useState } from 'react';
import { AppLink } from '../components/AppLink';
import { BrandMark } from '../components/BrandMark';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { useApp } from '../context/AppContext';
import { HERO_VENUE_IMAGE } from '../data/seed';

export const RegisterPage: React.FC = () => {
  const { currentUser, authLoading, currentSearch, signInWithGoogle, navigate } = useApp();
  const [accountIntent, setAccountIntent] = useState<'customer' | 'company'>('customer');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params = new URLSearchParams(currentSearch);
  const nextPath = params.get('next');

  useEffect(() => {
    if (!authLoading && currentUser) {
      if (nextPath && nextPath.startsWith('/')) {
        navigate(nextPath);
      } else if (accountIntent === 'company' || currentUser.role === 'company') {
        navigate('/host');
      } else if (currentUser.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/my-bookings');
      }
    }
  }, [authLoading, currentUser, nextPath, accountIntent, navigate]);

  const handleGoogleOnboarding = async () => {
    setError(null);
    setSubmitting(true);
    const res = await signInWithGoogle();
    setSubmitting(false);
    if (!res.ok || !res.data) {
      setError(res.error || 'Could not create your Venueora account.');
      return;
    }
    if (nextPath && nextPath.startsWith('/')) {
      navigate(nextPath);
    } else if (accountIntent === 'company' || res.data.role === 'company') {
      navigate('/host');
    } else if (res.data.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/my-bookings');
    }
  };

  return (
    <PublicLayout>
      <div className="auth-split">
        <div className="auth-split__visual">
          <ImageWithFallback src={HERO_VENUE_IMAGE} alt="Venueora event space" />
          <div>
            <BrandMark variant="dark" />
          </div>
          <div>
            <h2>Join the Venueora marketplace</h2>
            <p>
              Book verified event spaces for your next gathering—or register as a Venue Company to
              publish your halls, rooftops, studios, and gardens.
            </p>
          </div>
        </div>

        <div className="auth-split__form">
          <h1 style={{ fontSize: '1.7rem' }}>Create an account</h1>
          <p className="section__hint" style={{ marginBottom: '16px' }}>
            Choose how you plan to get started with Venueora, then continue with Google.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              marginBottom: '18px',
            }}
          >
            <button
              type="button"
              className={`btn ${accountIntent === 'customer' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setAccountIntent('customer')}
            >
              Book Venues
            </button>
            <button
              type="button"
              className={`btn ${accountIntent === 'company' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setAccountIntent('company')}
            >
              List Venue Spaces
            </button>
          </div>

          {error && (
            <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
              <span>{error}</span>
            </div>
          )}

          <div className="form-actions" style={{ marginTop: 0 }}>
            <button
              className="btn btn-primary btn-block btn-lg"
              type="button"
              disabled={submitting || authLoading}
              onClick={handleGoogleOnboarding}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>
                {submitting
                  ? 'Creating account...'
                  : accountIntent === 'company'
                  ? 'Continue as Venue Company'
                  : 'Continue with Google'}
              </span>
            </button>
          </div>

          <div className="notice" style={{ marginTop: '20px' }}>
            {accountIntent === 'company'
              ? 'After signing in with Google, you will enter your company name and can immediately upload your spaces.'
              : 'Your Google email is verified automatically and used to track your booking requests and confirmations.'}
          </div>

          <div className="auth-split__foot">
            Already have an account?{' '}
            <AppLink to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}>
              Sign in
            </AppLink>
            .
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
