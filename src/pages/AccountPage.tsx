import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AppLink } from '../components/AppLink';
import { PartnerLayout } from '../components/PartnerLayout';
import { PublicLayout } from '../components/PublicLayout';
import { useApp } from '../context/AppContext';
import {
  formatDateTime,
  getCompanyStorefrontUrl,
  slugifyCompanyName,
} from '../utils/format';

export const AccountPage: React.FC = () => {
  const { currentUser, authLoading, updateProfile, seedDemoData, openConfirm, addFlash, navigate } = useApp();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [companyName, setCompanyName] = useState(currentUser?.companyName || '');
  const [companySlug, setCompanySlug] = useState(
    currentUser?.companySlug ||
      (currentUser?.companyName ? slugifyCompanyName(currentUser.companyName) : '')
  );
  const [companyDescription, setCompanyDescription] = useState(
    currentUser?.companyDescription || ''
  );
  const [copied, setCopied] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!currentUser) {
      navigate('/login?next=/account');
    } else {
      setFullName(currentUser.fullName);
      setCompanyName(currentUser.companyName || '');
      setCompanySlug(
        currentUser.companySlug ||
          (currentUser.companyName ? slugifyCompanyName(currentUser.companyName) : '')
      );
      setCompanyDescription(currentUser.companyDescription || '');
    }
  }, [authLoading, currentUser, navigate]);

  if (authLoading || !currentUser) {
    return (
      <PublicLayout title="Account settings" lede="Loading your Venueora profile...">
        <div className="notice">
          {authLoading ? (
            'Checking authentication status...'
          ) : (
            <>
              Redirecting to <AppLink to="/login?next=/account">Sign In</AppLink>...
            </>
          )}
        </div>
      </PublicLayout>
    );
  }

  const isCompanyOrAdmin = currentUser.role === 'company' || currentUser.role === 'admin';
  const activeSlug =
    currentUser.companySlug ||
    (currentUser.companyName ? slugifyCompanyName(currentUser.companyName) : '');
  const previewSlug =
    companySlug.trim() || (companyName.trim() ? slugifyCompanyName(companyName) : '');
  const storefrontUrl = activeSlug ? getCompanyStorefrontUrl(activeSlug) : '';

  const handleCopyLink = async () => {
    if (!storefrontUrl) return;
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
      addFlash('success', 'Direct storefront link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      addFlash('info', `Shareable link: ${storefrontUrl}`);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setSaving(true);
    const res = isCompanyOrAdmin
      ? await updateProfile(fullName, companyName, companyDescription, companySlug)
      : await updateProfile(fullName);
    setSaving(false);
    if (!res.ok) {
      setProfileError(res.error || 'Could not update profile.');
    }
  };

  const handleSeedDemo = () => {
    openConfirm({
      title: 'Restore sample venue catalog',
      message:
        'Restore the 6 sample Venueora venues and initial confirmed schedule slots in Cloud Firestore?',
      confirmLabel: 'Restore sample data',
      variant: 'danger',
      onConfirm: async () => {
        await seedDemoData();
      },
    });
  };

  const content = (
    <div className="detail-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <section className="card">
          <h2 style={{ marginBottom: '4px' }}>Profile information</h2>
          <p className="section__hint" style={{ marginBottom: '20px' }}>
            Keep your display name{isCompanyOrAdmin ? ' and company details' : ''} current for
            reservation updates. Email is verified by your Google account.
          </p>

          {profileError && (
            <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} noValidate>
            <div className="form-row">
              <div className="form-field">
                <label className="form-label" htmlFor="acct_name">
                  Full name
                </label>
                <input
                  className="form-input"
                  id="acct_name"
                  type="text"
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="acct_email">
                  Google email address
                </label>
                <input
                  className="form-input"
                  id="acct_email"
                  type="email"
                  value={currentUser.email}
                  disabled
                  readOnly
                />
              </div>
            </div>

            {isCompanyOrAdmin && (
              <>
                <div className="form-row">
                  <div className="form-field">
                    <label className="form-label" htmlFor="acct_company_name">
                      Venue company name
                    </label>
                    <input
                      className="form-input"
                      id="acct_company_name"
                      type="text"
                      maxLength={120}
                      placeholder="e.g. Eko Grand Hospitality Ltd."
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      required={currentUser.role === 'company'}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="acct_company_slug">
                      Personalized storefront URL handle
                    </label>
                    <input
                      className="form-input"
                      id="acct_company_slug"
                      type="text"
                      maxLength={80}
                      placeholder="e.g. eko-grand-hospitality"
                      value={companySlug}
                      onChange={(e) =>
                        setCompanySlug(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, '-')
                            .replace(/--+/g, '-')
                        )
                      }
                    />
                    {previewSlug && (
                      <p className="form-hint">
                        Direct URL: <code>/companies/{previewSlug}</code>
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="acct_company_desc">
                    Company overview (optional)
                  </label>
                  <textarea
                    className="form-input form-textarea"
                    id="acct_company_desc"
                    maxLength={400}
                    rows={3}
                    placeholder="Describe the venues your team operates."
                    value={companyDescription}
                    onChange={(e) => setCompanyDescription(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        </section>
      </div>

      <aside style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <section className="card">
          <h3>Account summary</h3>
          <ul className="detail-list">
            <li>
              <span className="key">Account type</span>
              <span className="value" style={{ textTransform: 'capitalize' }}>
                {currentUser.role === 'company' ? 'Venue Company' : currentUser.role}
              </span>
            </li>
            {currentUser.companyName && (
              <li>
                <span className="key">Company</span>
                <span className="value">{currentUser.companyName}</span>
              </li>
            )}
            {activeSlug && (
              <li>
                <span className="key">Storefront path</span>
                <span className="value">
                  <AppLink to={`/companies/${activeSlug}`}>/companies/{activeSlug}</AppLink>
                </span>
              </li>
            )}
            <li>
              <span className="key">Email</span>
              <span className="value">{currentUser.email}</span>
            </li>
            <li>
              <span className="key">Member since</span>
              <span className="value">{formatDateTime(currentUser.createdAt)}</span>
            </li>
          </ul>
          {storefrontUrl && (
            <div className="btn-group" style={{ marginTop: '14px' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyLink}>
                {copied ? (
                  <Check className="icon icon--sm" aria-hidden="true" />
                ) : (
                  <Copy className="icon icon--sm" aria-hidden="true" />
                )}
                <span>{copied ? 'Link Copied' : 'Copy Direct Link'}</span>
              </button>
              <AppLink className="btn btn-secondary btn-sm" to={`/companies/${activeSlug}`}>
                <ExternalLink className="icon icon--sm" aria-hidden="true" />
                <span>Open Storefront</span>
              </AppLink>
            </div>
          )}
        </section>

        {currentUser.role === 'customer' && (
          <section className="card">
            <h3>List your event spaces</h3>
            <p className="section__hint" style={{ marginBottom: '16px' }}>
              Want to publish event halls, studios, gardens, or rooftops on Venueora? Activate a
              Venue Company workspace at no cost.
            </p>
            <AppLink className="btn btn-secondary btn-block" to="/host">
              Register Venue Company
            </AppLink>
          </section>
        )}

        {currentUser.role === 'admin' && (
          <section className="card">
            <h3>Firestore sample catalog</h3>
            <p className="section__hint" style={{ marginBottom: '16px' }}>
              Seed or restore the 6 sample Venueora listings and schedule blocks in Cloud Firestore.
            </p>
            <button type="button" className="btn btn-danger-soft btn-block" onClick={handleSeedDemo}>
              Seed sample Firestore data
            </button>
          </section>
        )}
      </aside>
    </div>
  );

  if (currentUser.role === 'admin') {
    return (
      <AdminLayout
        title="Account settings"
        subtitle="Manage your administrator profile and Cloud Firestore workspace."
      >
        {content}
      </AdminLayout>
    );
  }

  if (currentUser.role === 'company') {
    return (
      <PartnerLayout
        title="Company profile & settings"
        subtitle="Update your venue company details and contact name."
      >
        {content}
      </PartnerLayout>
    );
  }

  return (
    <PublicLayout
      title="Account settings"
      lede="Manage your contact details and reservation workspace."
      breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Account' }]}
    >
      {content}
    </PublicLayout>
  );
};
