import { HERO_VENUE_IMAGE, VENUE_TYPE_IMAGES } from '../data/seed';
import { Venue } from '../types';
import { formatNaira, getVenueGalleryImages } from './format';

const JSON_LD_SCRIPT_ID = 'venueora-venue-jsonld';

function resolveAbsoluteUrl(rawUrl: string | undefined, fallbackPath: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }
  return `${origin}${fallbackPath}`;
}

function buildVenueMetaDescription(venue: Venue): string {
  const baseLead = `Book ${venue.name} in ${venue.location}. ${venue.venueType} for up to ${venue.capacity} guests starting at ${formatNaira(venue.basePrice)} via ${venue.companyName}.`;
  if (baseLead.length >= 135) {
    return baseLead.slice(0, 157).trimEnd() + (baseLead.length > 157 ? '…' : '');
  }
  const extra = venue.description.replace(/\s+/g, ' ').trim();
  const combined = extra ? `${baseLead} ${extra}` : baseLead;
  if (combined.length <= 160) return combined;
  return `${combined.slice(0, 157).trimEnd()}…`;
}

interface MetaSpec {
  attr: 'name' | 'property';
  key: string;
  content: string;
}

export function applyVenueSocialMeta(venue: Venue): () => void {
  if (typeof document === 'undefined') return () => {};

  const prevTitle = document.title;
  const gallery = getVenueGalleryImages(venue);
  const fallbackAsset = VENUE_TYPE_IMAGES[venue.venueType] || HERO_VENUE_IMAGE;
  const imageUrl = resolveAbsoluteUrl(gallery[0] || venue.imageUrl, fallbackAsset);
  const imageAlt = `${venue.name} — ${venue.venueType} in ${venue.location}`;
  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
  const pageTitle = `${venue.name} · Hosted by ${venue.companyName} | Venueora`;
  const description = buildVenueMetaDescription(venue);

  const specs: MetaSpec[] = [
    { attr: 'name', key: 'description', content: description },
    { attr: 'property', key: 'og:type', content: 'website' },
    { attr: 'property', key: 'og:site_name', content: 'Venueora' },
    { attr: 'property', key: 'og:title', content: pageTitle },
    { attr: 'property', key: 'og:description', content: description },
    { attr: 'property', key: 'og:url', content: canonicalUrl },
    { attr: 'property', key: 'og:image', content: imageUrl },
    { attr: 'property', key: 'og:image:alt', content: imageAlt },
    { attr: 'name', key: 'twitter:card', content: 'summary_large_image' },
    { attr: 'name', key: 'twitter:title', content: pageTitle },
    { attr: 'name', key: 'twitter:description', content: description },
    { attr: 'name', key: 'twitter:image', content: imageUrl },
    { attr: 'name', key: 'twitter:image:alt', content: imageAlt },
  ];

  const restores: Array<() => void> = [];

  document.title = pageTitle;
  restores.push(() => {
    document.title = prevTitle;
  });

  for (const spec of specs) {
    const selector = `meta[${spec.attr}="${spec.key}"]`;
    const existing = document.head.querySelector<HTMLMetaElement>(selector);
    if (existing) {
      const prevContent = existing.getAttribute('content');
      existing.setAttribute('content', spec.content);
      restores.push(() => {
        if (prevContent === null) {
          existing.removeAttribute('content');
        } else {
          existing.setAttribute('content', prevContent);
        }
      });
    } else {
      const el = document.createElement('meta');
      el.setAttribute(spec.attr, spec.key);
      el.setAttribute('content', spec.content);
      document.head.appendChild(el);
      restores.push(() => {
        el.remove();
      });
    }
  }

  // Canonical link
  const existingCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (existingCanonical) {
    const prevHref = existingCanonical.getAttribute('href');
    existingCanonical.setAttribute('href', canonicalUrl);
    restores.push(() => {
      if (prevHref === null) {
        existingCanonical.removeAttribute('href');
      } else {
        existingCanonical.setAttribute('href', prevHref);
      }
    });
  } else {
    const link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', canonicalUrl);
    document.head.appendChild(link);
    restores.push(() => {
      link.remove();
    });
  }

  // Schema.org EventVenue JSON-LD structured data
  const jsonLdImages = gallery
    .map((u) => resolveAbsoluteUrl(u, fallbackAsset))
    .filter(Boolean);

  const schemaData = {
    '@context': 'https://schema.org',
    '@type': 'EventVenue',
    name: venue.name,
    description,
    url: canonicalUrl,
    image: jsonLdImages.length > 0 ? jsonLdImages : [imageUrl],
    maximumAttendeeCapacity: venue.capacity,
    address: {
      '@type': 'PostalAddress',
      streetAddress: venue.location,
    },
    provider: {
      '@type': 'Organization',
      name: venue.companyName,
    },
    offers: {
      '@type': 'Offer',
      price: String(venue.basePrice),
      priceCurrency: 'NGN',
      availability:
        venue.status === 'active'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  let scriptEl = document.getElementById(JSON_LD_SCRIPT_ID) as HTMLScriptElement | null;
  const createdScript = !scriptEl;
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = JSON_LD_SCRIPT_ID;
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = JSON.stringify(schemaData);

  if (createdScript) {
    restores.push(() => {
      document.getElementById(JSON_LD_SCRIPT_ID)?.remove();
    });
  }

  return () => {
    for (let i = restores.length - 1; i >= 0; i--) {
      restores[i]();
    }
  };
}
