export type UserRole = 'customer' | 'company' | 'admin';

export interface User {
  id: string;
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyName?: string;
  companySlug?: string;
  companyDescription?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CompanyProfile {
  slug: string;
  ownerId: string;
  companyName: string;
  description: string;
  status?: VenueStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type VenueType =
  | 'Conference Hall'
  | 'Banquet Hall'
  | 'Outdoor Garden'
  | 'Rooftop'
  | 'Studio'
  | 'Auditorium'
  | 'Community Centre';

export type VenueStatus = 'active' | 'inactive';

export interface Venue {
  id: string;
  ownerId: string;
  companyName: string;
  companySlug?: string;
  name: string;
  venueType: VenueType;
  location: string;
  capacity: number;
  basePrice: number;
  description: string;
  amenities: string[];
  imageUrl: string;
  galleryUrls?: string[];
  status: VenueStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type EventType =
  | 'Wedding'
  | 'Conference'
  | 'Birthday'
  | 'Corporate Meeting'
  | 'Workshop'
  | 'Concert'
  | 'Other';

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

export interface StatusHistoryEntry {
  status: BookingStatus;
  label: string;
  timestamp: string;
  actorName?: string;
  note?: string;
}

export interface Booking {
  id: string;
  venueId: string;
  venueOwnerId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  eventType: EventType;
  guestCount: number;
  notes: string;
  status: BookingStatus;
  decisionNote?: string;
  createdAt: string;
  updatedAt: string;
  history: StatusHistoryEntry[];
}

export interface ConfirmedSlot {
  bookingId: string;
  venueId: string;
  venueOwnerId: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  status?: 'confirmed';
  createdAt?: string;
}

export interface FlashMessage {
  id: string;
  type: 'success' | 'danger' | 'warning' | 'info';
  message: string;
}

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => unknown | Promise<unknown>;
}
