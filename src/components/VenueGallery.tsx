import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, Images, X } from 'lucide-react';
import { ImageWithFallback } from './ImageWithFallback';

interface VenueGalleryProps {
  images: string[];
  venueName: string;
}

export const VenueGallery: React.FC<VenueGalleryProps> = ({ images, venueName }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeImages = images.length > 0 ? images : [''];
  const count = safeImages.length;
  const currentIdx = Math.min(activeIndex, count - 1);
  const currentUrl = safeImages[currentIdx];

  useEffect(() => {
    setActiveIndex(0);
  }, [images.join('|')]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && count > 1) {
        setActiveIndex((prev) => (prev + 1) % count);
      } else if (e.key === 'ArrowLeft' && count > 1) {
        setActiveIndex((prev) => (prev - 1 + count) % count);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, count]);

  const showPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const showNext = () => setActiveIndex((prev) => (prev + 1) % count);

  return (
    <div className="venue-gallery section">
      <div className="venue-gallery__stage">
        <div
          className="media-banner venue-gallery__banner"
          role="button"
          tabIndex={0}
          aria-label={`View ${venueName} photo ${currentIdx + 1} of ${count} in full screen`}
          onClick={() => setLightboxOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setLightboxOpen(true);
            }
          }}
        >
          <ImageWithFallback
            src={currentUrl}
            alt={`${venueName} — photo ${currentIdx + 1}`}
            loading="eager"
          />
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              className="venue-gallery__nav venue-gallery__nav--prev"
              onClick={showPrev}
              aria-label="Previous photo"
            >
              <ChevronLeft className="icon" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="venue-gallery__nav venue-gallery__nav--next"
              onClick={showNext}
              aria-label="Next photo"
            >
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
          </>
        )}

        <div className="venue-gallery__hud">
          <span className="venue-gallery__counter tabular-nums">
            <Images className="icon icon--sm" aria-hidden="true" />
            <span>
              {currentIdx + 1} / {count}
            </span>
          </span>
          <button
            type="button"
            className="venue-gallery__expand"
            onClick={() => setLightboxOpen(true)}
          >
            <Expand className="icon icon--sm" aria-hidden="true" />
            <span>{count > 1 ? `View all ${count} photos` : 'Expand photo'}</span>
          </button>
        </div>
      </div>

      {count > 1 && (
        <div className="venue-gallery__thumbs" role="tablist" aria-label="Venue photo thumbnails">
          {safeImages.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === currentIdx}
              aria-label={`Show photo ${idx + 1} of ${count}`}
              className={`venue-gallery__thumb ${idx === currentIdx ? 'is-active' : ''}`}
              onClick={() => setActiveIndex(idx)}
            >
              <ImageWithFallback src={url} alt={`${venueName} thumbnail ${idx + 1}`} />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${venueName} photo gallery`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="lightbox" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox__bar">
              <div>
                <strong>{venueName}</strong>
                <span className="tabular-nums">
                  Photo {currentIdx + 1} of {count}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-outline-white btn-sm"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close gallery"
              >
                <X className="icon icon--sm" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            <div className="lightbox__frame">
              {count > 1 && (
                <button
                  type="button"
                  className="lightbox__arrow lightbox__arrow--prev"
                  onClick={showPrev}
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="icon icon--lg" aria-hidden="true" />
                </button>
              )}

              <div className="lightbox__img-wrap">
                <ImageWithFallback
                  src={currentUrl}
                  alt={`${venueName} — photo ${currentIdx + 1}`}
                  loading="eager"
                />
              </div>

              {count > 1 && (
                <button
                  type="button"
                  className="lightbox__arrow lightbox__arrow--next"
                  onClick={showNext}
                  aria-label="Next photo"
                >
                  <ChevronRight className="icon icon--lg" aria-hidden="true" />
                </button>
              )}
            </div>

            {count > 1 && (
              <div className="lightbox__thumbs">
                {safeImages.map((url, idx) => (
                  <button
                    key={`${url}-lb-${idx}`}
                    type="button"
                    className={`venue-gallery__thumb ${idx === currentIdx ? 'is-active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Jump to photo ${idx + 1}`}
                  >
                    <ImageWithFallback src={url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
