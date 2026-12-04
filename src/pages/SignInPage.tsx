import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { AppLink } from '../components/AppLink';
import { BrandMark } from '../components/BrandMark';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { useApp } from '../context/AppContext';
import { ADMIN_BOOTSTRAP_EMAIL, HERO_VENUE_IMAGE } from '../data/seed';

export const SignInPage: React.FC = () => {
  const { currentUser, authLoading, currentSearch, signInWithGoogle, navigate } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params = new URLSearchParams(currentSearch);
  const nextPath = params.get('next');

  useEffect(() => {
    if (!authLoading && currentUser) {
      if (nextPath && nextPath.startsWith('/')) {
        navigate(nextPath);
      } else if (currentUser.role === 'admin') {
        navigate('/admin');
      } else if (currentUser.role === 'company') {
        navigate('/host');
      } else {
        navigate('/my-bookings');
      }
    }
  }, [authLoading, currentUser, nextPath, navigate]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    const res = await signInWithGoogle();
    setSubmitting(false);
    if (!res.ok || !res.data) {
      setError(res.error || 'Could not sign in with Google.');
      return;
    }
    if (nextPath && nextPath.startsWith('/')) {
      navigate(nextPath);
    } else if (res.data.role === 'admin') {
      navigate('/admin');
    } else if (res.data.role === 'company') {
      navigate('/host');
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
            <h2>Welcome back to Venueora</h2>
            <p>
              Sign in with Google to submit venue reservation requests, publish your company’s event
              spaces, or track confirmation updates in real time.
            </p>
          </div>
        </div>

        <div className="auth-split__form">
          <h1 style={{ fontSize: '1.7rem' }}>Sign in to Venueora</h1>
          <p className="section__hint" style={{ marginBottom: '20px' }}>
            Use your verified Google account to access your bookings or your Venue Partner portal.
          </p>

          {error && (
            <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
              <span>{error}</span>
            </div>
          )}

          <div className="form-actions" style={{ marginTop: 0, marginBottom: '20px' }}>
            <button
              className="btn btn-primary btn-block btn-lg"
              type="button"
              disabled={submitting || authLoading}
              onClick={handleGoogleSignIn}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{submitting ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
          </div>

          <div className="demo-panel">
            <p className="demo-panel__title">Marketplace accounts</p>
            <div className="demo-account" style={{ alignItems: 'flex-start', gap: '10px' }}>
              <ShieldCheck
                className="icon icon--sm"
                style={{ flexShrink: 0, marginTop: '2px' }}
                aria-hidden="true"
              />
              <div>
                <span className="demo-account__role">Verified Google Auth</span>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
                  Book spaces from any verified company, or activate a Venue Partner workspace from{' '}
                  <AppLink to="/host">List Your Venue</AppLink>. Platform ops ({ADMIN_BOOTSTRAP_EMAIL})
                  retain admin access.
                </p>
              </div>
            </div>
          </div>

          <div className="auth-split__foot">
            New to Venueora?{' '}
            <AppLink to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}>
              Create an account
            </AppLink>
            .
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
