import React from 'react';
import { ArrowLeft, CalendarPlus } from 'lucide-react';
import { AppLink } from '../components/AppLink';
import { PublicLayout } from '../components/PublicLayout';
import { Venue3DViewer } from '../components/Venue3DViewer';
import { useApp } from '../context/AppContext';

interface Venue3DTourPageProps {
  venueId?: string;
}

export const Venue3DTourPage: React.FC<Venue3DTourPageProps> = ({ venueId }) => {
  const { venues, currentUser, navigate } = useApp();

  const activeVenues = venues.filter((v) => v.status === 'active');
  const venue = venueId
    ? venues.find((v) => v.id === venueId)
    : activeVenues[0] || venues[0];

  if (!venue) {
    return (
      <PublicLayout title="3D Venue Tour">
        <div className="empty-state">
          <h2>No venue selected</h2>
          <p>Choose an active venue from the directory to launch an interactive 3D walkthrough.</p>
          <AppLink className="btn btn-primary" to="/venues">
            Explore Venues
          </AppLink>
        </div>
      </PublicLayout>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#0b1322',
      }}
    >
      {/* Minimal Top Bar Overlay (no backdrop-filter over WebGL) */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          right: '16px',
          zIndex: 25,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            borderRadius: '12px',
            padding: '8px 12px',
            color: '#f8fafc',
            pointerEvents: 'auto',
          }}
        >
          <AppLink
            className="btn btn-sm"
            to={`/venues/${venue.id}`}
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            <ArrowLeft className="icon icon--sm" aria-hidden="true" />
            <span>Back</span>
          </AppLink>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.2 }}>{venue.name}</div>
            <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>
              {venue.venueType} · Up to {venue.capacity} guests
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            pointerEvents: 'auto',
          }}
        >
          <select
            aria-label="Switch 3D venue"
            value={venue.id}
            onChange={(e) => navigate(`/venues/${e.target.value}/3d`)}
            style={{
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#f8fafc',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {(activeVenues.length > 0 ? activeVenues : venues).map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.venueType})
              </option>
            ))}
          </select>

          {venue.status === 'active' && (
            <AppLink
              className="btn btn-primary btn-sm"
              to={
                currentUser
                  ? `/venues/${venue.id}/book`
                  : `/login?next=/venues/${venue.id}/book`
              }
            >
              <CalendarPlus className="icon icon--sm" aria-hidden="true" />
              <span>Request Booking</span>
            </AppLink>
          )}
        </div>
      </div>

      <Venue3DViewer venue={venue} />
    </div>
  );
};
