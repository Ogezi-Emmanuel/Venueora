import React from 'react';
import { ArrowRight, Box, Building2, Images, MapPin, Users } from 'lucide-react';
import { Venue } from '../types';
import { formatNaira, getVenueCompanySlug, getVenueGalleryImages } from '../utils/format';
import { AppLink } from './AppLink';
import { ImageWithFallback } from './ImageWithFallback';

interface VenueCardProps {
  venue: Venue;
  index?: number;
}

export const VenueCard: React.FC<VenueCardProps> = ({ venue, index = 0 }) => {
  const companySlug = getVenueCompanySlug(venue);
  const gallery = getVenueGalleryImages(venue);

  return (
    <article
      className="venue-card"
      style={{ '--stagger': index } as React.CSSProperties}
    >
      <div className="venue-card__media">
        <AppLink to={`/venues/${venue.id}`} tabIndex={-1} aria-hidden="true">
          <ImageWithFallback src={venue.imageUrl} alt={venue.name} loading="lazy" />
        </AppLink>
        <div className="venue-card__badge-row">
          <span className="venue-card__type">{venue.venueType}</span>
          {venue.isSample && <span className="venue-card__sample">Sample listing</span>}
        </div>
        {gallery.length > 1 && (
          <span className="venue-card__photo-count tabular-nums" aria-label={`${gallery.length} photos`}>
            <Images className="icon icon--sm" aria-hidden="true" />
            <span>{gallery.length}</span>
          </span>
        )}
      </div>

      <div className="venue-card__body">
        <h2 className="venue-card__name">
          <AppLink to={`/venues/${venue.id}`}>{venue.name}</AppLink>
        </h2>
        <p style={{ marginBottom: '4px' }}>
          <AppLink
            to={`/companies/${companySlug}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: 'var(--teal-dark)',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <Building2 className="icon icon--sm" aria-hidden="true" />
            <span>Hosted by {venue.companyName}</span>
          </AppLink>
        </p>
        <p className="venue-card__location">
          <MapPin className="icon icon--sm" aria-hidden="true" />
          <span>{venue.location}</span>
        </p>
        <p className="venue-card__desc">{venue.description}</p>
        <div className="venue-card__meta">
          <span className="venue-card__cap tabular-nums">
            <Users className="icon icon--sm" aria-hidden="true" />
            <span>Up to {venue.capacity} guests</span>
          </span>
          <span className="venue-card__price tabular-nums">
            From <strong>{formatNaira(venue.basePrice)}</strong>
          </span>
        </div>
        <div className="venue-card__foot" style={{ display: 'flex', gap: '8px' }}>
          <AppLink className="btn btn-secondary btn-sm venue-card__cta" style={{ flex: 1 }} to={`/venues/${venue.id}`}>
            <span>View Details</span>
            <ArrowRight className="icon icon--sm venue-card__arrow" aria-hidden="true" />
          </AppLink>
          <AppLink
            className="btn btn-ghost btn-sm venue-card__3d-btn"
            to={`/venues/${venue.id}/3d`}
            aria-label={`Open 3D tour for ${venue.name}`}
          >
            <Box className="icon icon--sm venue-card__3d-icon" aria-hidden="true" />
            <span>3D</span>
          </AppLink>
        </div>
      </div>
    </article>
  );
};
