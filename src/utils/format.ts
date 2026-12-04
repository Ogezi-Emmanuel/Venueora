import { BookingStatus, ConfirmedSlot, Venue, VenueStatus } from '../types';

export const COMPANY_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidCompanySlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 80 && COMPANY_SLUG_REGEX.test(slug);
}

export function slugifyCompanyName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  if (cleaned.length >= 2) return cleaned;
  if (cleaned.length === 1) return `${cleaned}-co`;
  return 'venue-company';
}

export function getVenueCompanySlug(venue: Pick<Venue, 'companyName' | 'companySlug'>): string {
  if (venue.companySlug && isValidCompanySlug(venue.companySlug)) {
    return venue.companySlug;
  }
  return slugifyCompanyName(venue.companyName || 'Venueora Curated Spaces');
}

export function getCompanyStorefrontUrl(slug: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/companies/${slug}`;
}

export function getVenueGalleryImages(venue: Pick<Venue, 'imageUrl' | 'galleryUrls'>): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const pushClean = (url?: string) => {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    ordered.push(trimmed);
  };
  pushClean(venue.imageUrl);
  if (Array.isArray(venue.galleryUrls)) {
    for (const u of venue.galleryUrls) {
      pushClean(u);
    }
  }
  return ordered.slice(0, 10);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateShort(isoDateOrTimestamp: string): string {
  const datePart = isoDateOrTimestamp.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoDateOrTimestamp;
  const [year, monthStr, dayStr] = parts;
  const monthIdx = Number(monthStr) - 1;
  const monthName = MONTHS[monthIdx] || monthStr;
  return `${dayStr.padStart(2, '0')} ${monthName} ${year}`;
}

export function formatDateTime(timestamp: string): string {
  const dateLabel = formatDateShort(timestamp);
  const timeMatch = timestamp.match(/T(\d{2}:\d{2})/);
  if (!timeMatch) return dateLabel;
  return `${dateLabel}, ${timeMatch[1]}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length < 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

export function hasTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = parseTimeToMinutes(startA);
  const a1 = parseTimeToMinutes(endA);
  const b0 = parseTimeToMinutes(startB);
  const b1 = parseTimeToMinutes(endB);
  if ([a0, a1, b0, b1].some(Number.isNaN)) return false;
  // Adjacent intervals (e.g. 10:00–12:00 and 12:00–14:00) do NOT conflict.
  return a0 < b1 && b0 < a1;
}

export function findConflictingConfirmedSlots(
  slots: ConfirmedSlot[],
  venueId: string,
  eventDate: string,
  startTime: string,
  endTime: string,
  excludeBookingId?: string
): ConfirmedSlot[] {
  return slots.filter(
    (s) =>
      s.bookingId !== excludeBookingId &&
      s.venueId === venueId &&
      s.eventDate === eventDate &&
      hasTimeOverlap(startTime, endTime, s.startTime, s.endTime)
  );
}

export function formatStatusLabel(status: BookingStatus | VenueStatus): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'confirmed':
      return 'Confirmed';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
    case 'active':
      return 'Active';
    case 'inactive':
      return 'Inactive';
  }
}

export function nowIsoLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`;
}

export function timestampToIso(val: unknown): string {
  if (!val) return nowIsoLocal();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    const d = (val as { toDate: () => Date }).toDate();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
      d.getMinutes()
    )}:${pad(d.getSeconds())}`;
  }
  return nowIsoLocal();
}
