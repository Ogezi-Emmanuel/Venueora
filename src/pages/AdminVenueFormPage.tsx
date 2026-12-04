import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AppLink } from '../components/AppLink';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PublicLayout } from '../components/PublicLayout';
import { VenuePhotoManager } from '../components/VenuePhotoManager';
import { useApp } from '../context/AppContext';
import { DEFAULT_COMPANY_NAME, VENUE_TYPES, VENUE_TYPE_IMAGES } from '../data/seed';
import { Venue, VenueStatus, VenueType } from '../types';
import { getVenueGalleryImages } from '../utils/format';

interface AdminVenueFormPageProps {
  venueId?: string;
}

const COMMON_AMENITIES = [
  'Air conditioning',
  'Parking',
  'Wi-Fi',
  'Projector',
  'Stage',
  'Sound system',
  'Generator backup',
  'Catering kitchen',
];

function getInitialFormPhotos(venue?: Venue): string[] {
  if (!venue) return [];
  if (Array.isArray(venue.galleryUrls) && venue.galleryUrls.length > 0) {
    return getVenueGalleryImages(venue);
  }
  if (venue.imageUrl && venue.imageUrl !== VENUE_TYPE_IMAGES[venue.venueType]) {
    return [venue.imageUrl];
  }
  return [];
}

export const AdminVenueFormPage: React.FC<AdminVenueFormPageProps> = ({ venueId }) => {
  const { currentUser, authLoading, venues, createVenue, updateVenue, navigate } = useApp();
  const existing = venueId !== undefined ? venues.find((v) => v.id === venueId) : undefined;
  const isEditing = venueId !== undefined;

  const [companyName, setCompanyName] = useState(
    existing?.companyName || currentUser?.companyName || DEFAULT_COMPANY_NAME
  );
  const [name, setName] = useState(existing?.name || '');
  const [venueType, setVenueType] = useState<VenueType>(existing?.venueType || 'Conference Hall');
  const [location, setLocation] = useState(existing?.location || '');
  const [capacity, setCapacity] = useState(existing ? String(existing.capacity) : '200');
  const [basePrice, setBasePrice] = useState(existing ? String(existing.basePrice) : '350000');
  const [status, setStatus] = useState<VenueStatus>(existing?.status || 'active');
  const [description, setDescription] = useState(existing?.description || '');
  const [amenitiesText, setAmenitiesText] = useState(
    existing ? existing.amenities.join(', ') : 'Air conditioning, Parking, Wi-Fi'
  );
  const [photos, setPhotos] = useState<string[]>(() => getInitialFormPhotos(existing));
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const syncedIdRef = useRef<string | undefined>(existing?.id);

  useEffect(() => {
    if (existing && syncedIdRef.current !== existing.id) {
      syncedIdRef.current = existing.id;
      setCompanyName(existing.companyName || DEFAULT_COMPANY_NAME);
      setName(existing.name);
      setVenueType(existing.venueType);
      setLocation(existing.location);
      setCapacity(String(existing.capacity));
      setBasePrice(String(existing.basePrice));
      setStatus(existing.status);
      setDescription(existing.description);
      setAmenitiesText(existing.amenities.join(', '));
      setPhotos(getInitialFormPhotos(existing));
    }
  }, [existing]);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      const target = isEditing ? `/admin/venues/${venueId}/edit` : '/admin/venues/new';
      navigate(`/login?next=${encodeURIComponent(target)}`);
    }
  }, [authLoading, currentUser, isEditing, venueId, navigate]);

  if (authLoading) return null;

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <PublicLayout title="Administrator access required">
        <div className="notice notice--warning">
          Please <AppLink to="/login">sign in as an administrator</AppLink> to manage venues.
        </div>
      </PublicLayout>
    );
  }

  if (isEditing && !existing) {
    return (
      <AdminLayout
        title="Venue not found"
        subtitle="The requested venue listing could not be found."
        headerActions={
          <AppLink className="btn btn-secondary btn-sm" to="/admin/venues">
            Back to venues
          </AppLink>
        }
      >
        <div className="empty-state">
          <h3>Venue #{venueId} not found</h3>
          <p>Return to the venues list to select another listing.</p>
          <AppLink className="btn btn-primary" to="/admin/venues">
            View venues
          </AppLink>
        </div>
      </AdminLayout>
    );
  }

  const parsedAmenities = amenitiesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleAmenityChip = (amenity: string) => {
    const exists = parsedAmenities.some((a) => a.toLowerCase() === amenity.toLowerCase());
    const next = exists
      ? parsedAmenities.filter((a) => a.toLowerCase() !== amenity.toLowerCase())
      : [...parsedAmenities, amenity];
    setAmenitiesText(next.join(', '));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (uploadingImage) {
      setError('Please wait for your venue photo uploads to finish before saving.');
      return;
    }

    const capNum = Number(capacity);
    const priceNum = Number(basePrice);
    if (companyName.trim().length < 2) {
      setError('Please enter the operating company name.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Please enter a venue name.');
      return;
    }
    if (location.trim().length < 2) {
      setError('Please enter the street address or area.');
      return;
    }
    if (!Number.isFinite(capNum) || capNum < 1) {
      setError('Capacity must be at least 1 guest.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError('Base price must be zero or higher.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please enter a short description (at least 10 characters).');
      return;
    }

    const payload = {
      companyName: companyName.trim(),
      name,
      venueType,
      location,
      capacity: capNum,
      basePrice: priceNum,
      description,
      amenities: parsedAmenities,
      imageUrl: photos[0] || undefined,
      galleryUrls: photos,
      status,
    };

    setSubmitting(true);
    const res =
      isEditing && existing ? await updateVenue(existing.id, payload) : await createVenue(payload);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not save venue.');
      return;
    }
    navigate('/admin/venues');
  };

  const previewImage = photos[0] || VENUE_TYPE_IMAGES[venueType];

  return (
    <AdminLayout
      title={isEditing ? `Edit: ${existing?.name}` : 'New Venue'}
      subtitle={
        isEditing
          ? 'Update capacity, pricing, description, amenities, or listing status.'
          : 'Publish a new event space to the Venueora directory.'
      }
      headerActions={
        <AppLink className="btn btn-secondary btn-sm" to="/admin/venues">
          <ArrowLeft className="icon icon--sm" aria-hidden="true" />
          <span>Back to venues</span>
        </AppLink>
      }
    >
      <div className="detail-grid">
        <section className="card">
          {error && (
            <div className="alert alert--danger" role="alert" style={{ marginBottom: '16px' }}>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-field">
                <label className="form-label" htmlFor="venue_company_name">
                  Operating company name
                </label>
                <input
                  className="form-input"
                  id="venue_company_name"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Marina Events Group"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="venue_name">
                  Venue name
                </label>
                <input
                  className="form-input"
                  id="venue_name"
                  type="text"
                  placeholder="e.g. Victoria Grand Hall"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label className="form-label" htmlFor="venue_type">
                  Venue type
                </label>
                <select
                  className="form-input form-select"
                  id="venue_type"
                  value={venueType}
                  onChange={(e) => setVenueType(e.target.value as VenueType)}
                >
                  {VENUE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="venue_status">
                  Listing status
                </label>
                <select
                  className="form-input form-select"
                  id="venue_status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as VenueStatus)}
                >
                  <option value="active">Active (visible in discovery)</option>
                  <option value="inactive">Inactive (hidden from discovery)</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="venue_location">
                Location / Street address
              </label>
              <input
                className="form-input"
                id="venue_location"
                type="text"
                placeholder="e.g. 14 Akin Adesola Street, Victoria Island"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label className="form-label" htmlFor="venue_capacity">
                  Max capacity (guests)
                </label>
                <input
                  className="form-input"
                  id="venue_capacity"
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="venue_price">
                  Base starting price (₦)
                </label>
                <input
                  className="form-input"
                  id="venue_price"
                  type="number"
                  min={0}
                  step="1000"
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="venue_desc">
                Description
              </label>
              <textarea
                className="form-input form-textarea"
                id="venue_desc"
                placeholder="Describe layout, stage or seating configuration, and ideal event formats..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="venue_amenities">
                Amenities (comma-separated)
              </label>
              <input
                className="form-input"
                id="venue_amenities"
                type="text"
                placeholder="Projector, Stage, Air conditioning, Parking"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
              />
              <div className="btn-group" style={{ marginTop: '8px' }}>
                {COMMON_AMENITIES.map((item) => {
                  const active = parsedAmenities.some(
                    (a) => a.toLowerCase() === item.toLowerCase()
                  );
                  return (
                    <button
                      key={item}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => toggleAmenityChip(item)}
                    >
                      {active ? `✓ ${item}` : `+ ${item}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <VenuePhotoManager
              ownerId={existing?.ownerId || currentUser.uid}
              venueFolder={existing?.id || 'draft-venue'}
              venueType={venueType}
              photos={photos}
              onChange={setPhotos}
              onUploadStateChange={setUploadingImage}
            />

            <div className="form-actions">
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={submitting || uploadingImage}
              >
                {uploadingImage
                  ? 'Uploading photos...'
                  : submitting
                  ? 'Saving...'
                  : isEditing
                  ? 'Save changes'
                  : 'Create venue'}
              </button>
              <AppLink className="btn btn-secondary btn-lg" to="/admin/venues">
                Cancel
              </AppLink>
            </div>
          </form>
        </section>

        <aside>
          <section className="card card--flush">
            <div className="media-banner" style={{ borderRadius: 0, border: 'none' }}>
              <ImageWithFallback src={previewImage} alt={name || venueType} />
            </div>
            <div className="card__body">
              <p className="section__eyebrow" style={{ marginBottom: '4px' }}>
                {venueType}
                {photos.length > 1 ? ` · ${photos.length} photos` : ''}
              </p>
              <h3 style={{ marginBottom: '4px' }}>{name || 'Venue preview'}</h3>
              <p className="sample-note" style={{ marginBottom: '4px' }}>
                Hosted by {companyName || DEFAULT_COMPANY_NAME}
              </p>
              <p className="sample-note" style={{ marginBottom: 0 }}>
                {location || 'Location will appear here'}
              </p>
            </div>
          </section>
        </aside>
      </div>
    </AdminLayout>
  );
};
