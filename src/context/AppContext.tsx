import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  DEFAULT_COMPANY_NAME,
  SEED_COMPANIES,
  SEED_CONFIRMED_SLOTS,
  SEED_VENUES,
  VENUE_TYPE_IMAGES,
  buildSeedBookings,
} from '../data/seed';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  Booking,
  CompanyProfile,
  ConfirmDialogOptions,
  ConfirmedSlot,
  EventType,
  FlashMessage,
  User,
  UserRole,
  Venue,
  VenueStatus,
  VenueType,
} from '../types';
import {
  findConflictingConfirmedSlots,
  getVenueCompanySlug,
  isValidCompanySlug,
  nowIsoLocal,
  parseTimeToMinutes,
  slugifyCompanyName,
  timestampToIso,
} from '../utils/format';

interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface VenueInput {
  name: string;
  companyName?: string;
  companySlug?: string;
  venueType: VenueType;
  location: string;
  capacity: number;
  basePrice: number;
  description: string;
  amenities: string[];
  imageUrl?: string;
  galleryUrls?: string[];
  status: VenueStatus;
}

export interface BookingInput {
  venueId: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  eventType: EventType;
  guestCount: number;
  notes: string;
}

interface AppContextValue {
  users: User[];
  companies: CompanyProfile[];
  venues: Venue[];
  bookings: Booking[];
  confirmedSlots: ConfirmedSlot[];
  currentUser: User | null;
  authLoading: boolean;
  venuesFromDb: boolean;
  currentPath: string;
  currentSearch: string;
  flashes: FlashMessage[];
  confirmDialog: ConfirmDialogOptions | null;
  navigate: (to: string) => void;
  addFlash: (type: FlashMessage['type'], message: string) => void;
  dismissFlash: (id: string) => void;
  clearFlashes: () => void;
  openConfirm: (options: ConfirmDialogOptions) => void;
  closeConfirm: () => void;
  signInWithGoogle: () => Promise<ActionResult<User>>;
  logout: () => Promise<void>;
  updateProfile: (
    fullName: string,
    companyName?: string,
    companyDescription?: string,
    companySlug?: string
  ) => Promise<ActionResult>;
  becomeVenueCompany: (
    companyName: string,
    companyDescription?: string,
    companySlug?: string
  ) => Promise<ActionResult<User>>;
  createBooking: (input: BookingInput) => Promise<ActionResult<Booking>>;
  cancelOwnBooking: (bookingId: string) => Promise<ActionResult>;
  confirmBooking: (bookingId: string, decisionNote?: string) => Promise<ActionResult>;
  rejectBooking: (bookingId: string, decisionNote?: string) => Promise<ActionResult>;
  adminCancelBooking: (bookingId: string, decisionNote?: string) => Promise<ActionResult>;
  createVenue: (input: VenueInput) => Promise<ActionResult<Venue>>;
  updateVenue: (venueId: string, input: VenueInput) => Promise<ActionResult<Venue>>;
  toggleVenueStatus: (venueId: string) => Promise<ActionResult<Venue>>;
  deleteVenue: (venueId: string) => Promise<ActionResult>;
  seedDemoData: () => Promise<ActionResult>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeCleanId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function normalizeGalleryUrls(galleryUrls?: string[], coverUrl?: string): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  const add = (u?: string) => {
    const s = typeof u === 'string' ? u.trim() : '';
    if (!s || s.length > 2048 || seen.has(s) || s.includes('lh3.googleusercontent.com/aida/')) return;
    seen.add(s);
    list.push(s);
  };
  if (Array.isArray(galleryUrls)) {
    for (const item of galleryUrls) add(item);
  }
  add(coverUrl);
  return list.slice(0, 10);
}

function mapCompanyDoc(id: string, data: Record<string, unknown>): CompanyProfile {
  const companyName = String(data.companyName || DEFAULT_COMPANY_NAME);
  const slug =
    typeof data.slug === 'string' && isValidCompanySlug(data.slug)
      ? data.slug
      : isValidCompanySlug(id)
      ? id
      : slugifyCompanyName(companyName);
  return {
    slug,
    ownerId: String(data.ownerId || ''),
    companyName,
    description: String(data.description || ''),
    status: (data.status as VenueStatus) || 'active',
    isSample: Boolean(data.isSample),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapVenueDoc(id: string, data: Record<string, unknown>): Venue {
  const vType = data.venueType as VenueType;
  const rawImg = typeof data.imageUrl === 'string' ? data.imageUrl.trim() : '';
  const img =
    rawImg && !rawImg.includes('lh3.googleusercontent.com/aida/')
      ? rawImg
      : VENUE_TYPE_IMAGES[vType] || VENUE_TYPE_IMAGES['Conference Hall'];
  const companyName = String(data.companyName || DEFAULT_COMPANY_NAME);
  const companySlug =
    typeof data.companySlug === 'string' && isValidCompanySlug(data.companySlug)
      ? data.companySlug
      : slugifyCompanyName(companyName);
  const galleryUrls = Array.isArray(data.galleryUrls)
    ? data.galleryUrls
        .map(String)
        .map((s) => s.trim())
        .filter((s) => Boolean(s) && !s.includes('lh3.googleusercontent.com/aida/'))
        .slice(0, 10)
    : undefined;
  return {
    id: String(data.id || id),
    ownerId: String(data.ownerId || ''),
    companyName,
    companySlug,
    name: String(data.name || ''),
    venueType: vType,
    location: String(data.location || ''),
    capacity: Number(data.capacity || 0),
    basePrice: Number(data.basePrice || 0),
    description: String(data.description || ''),
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    imageUrl: img,
    galleryUrls: galleryUrls && galleryUrls.length > 0 ? galleryUrls : undefined,
    status: (data.status as VenueStatus) || 'active',
    isSample: Boolean(data.isSample),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapBookingDoc(id: string, data: Record<string, unknown>): Booking {
  return {
    id: String(data.id || id),
    venueId: String(data.venueId || ''),
    venueOwnerId: String(data.venueOwnerId || ''),
    userId: String(data.userId || ''),
    customerName: String(data.customerName || 'Customer'),
    customerEmail: String(data.customerEmail || ''),
    eventDate: String(data.eventDate || ''),
    startTime: String(data.startTime || ''),
    endTime: String(data.endTime || ''),
    eventType: data.eventType as EventType,
    guestCount: Number(data.guestCount || 1),
    notes: String(data.notes || ''),
    status: data.status as Booking['status'],
    decisionNote: String(data.decisionNote || ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    history: Array.isArray(data.history) ? data.history : [],
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [dbVenues, setDbVenues] = useState<Venue[]>([]);
  const [venuesFromDb, setVenuesFromDb] = useState(false);
  const [dbCompanies, setDbCompanies] = useState<CompanyProfile[]>([]);
  const [dbConfirmedSlots, setDbConfirmedSlots] = useState<ConfirmedSlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [fatalError, setFatalError] = useState<Error | null>(null);
  const autoSeedAttemptedRef = useRef(false);

  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));
  const [flashes, setFlashes] = useState<FlashMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const handlePopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const addFlash = useCallback((type: FlashMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setFlashes((prev) => [...prev, { id, type, message }]);
  }, []);

  const dismissFlash = useCallback((id: string) => {
    setFlashes((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearFlashes = useCallback(() => {
    setFlashes([]);
  }, []);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    const nextPath = url.pathname;
    const nextSearch = url.search;
    const nextHref = `${nextPath}${nextSearch}${url.hash}`;

    window.history.pushState({}, '', nextHref);
    setLocationState({ pathname: nextPath, search: nextSearch });

    if (url.hash) {
      const targetId = url.hash.slice(1);
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const openConfirm = useCallback((options: ConfirmDialogOptions) => {
    setConfirmDialog(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const runWithFirestoreBoundary = useCallback(
    (err: unknown, op: OperationType, path: string): ActionResult<never> => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        const errorObj = wrapped instanceof Error ? wrapped : new Error(String(wrapped));
        console.error(errorObj);
        if (
          errorObj.message.includes('Missing or insufficient permissions') ||
          errorObj.message.includes('permission-denied')
        ) {
          setFatalError(errorObj);
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Database request failed.',
        };
      }
      return { ok: false, error: 'Database request failed.' };
    },
    []
  );

  // Sync Firebase user with /users/{uid}
  const syncUserProfile = useCallback(async (fbUser: FirebaseUser): Promise<User> => {
    const userRef = doc(db, 'users', fbUser.uid);
    const email = (fbUser.email || '').trim().toLowerCase();
    const displayName = (fbUser.displayName || email.split('@')[0] || 'Venueora User').trim();

    let isAdminGrant = fbUser.emailVerified && email === ADMIN_BOOTSTRAP_EMAIL;
    if (!isAdminGrant) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
        if (adminSnap.exists()) {
          isAdminGrant = true;
        }
      } catch {
        // Not an admin
      }
    }

    const targetRole: UserRole = isAdminGrant ? 'admin' : 'customer';

    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
    }

    if (!snap.exists()) {
      const newPayload = {
        uid: fbUser.uid,
        fullName: displayName.slice(0, 120),
        email: email.slice(0, 255),
        role: targetRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(userRef, newPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
      }
      const createdSnap = await getDoc(userRef);
      const data: Record<string, unknown> = createdSnap.data() || newPayload;
      return {
        id: fbUser.uid,
        uid: fbUser.uid,
        fullName: String(data.fullName || displayName),
        email: String(data.email || email),
        role: (data.role as UserRole) || targetRole,
        companyName: typeof data.companyName === 'string' ? data.companyName : undefined,
        companySlug:
          typeof data.companySlug === 'string' && isValidCompanySlug(data.companySlug)
            ? data.companySlug
            : undefined,
        companyDescription:
          typeof data.companyDescription === 'string' ? data.companyDescription : undefined,
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    }

    const existingData = snap.data();
    let resolvedRole = (existingData.role as UserRole) || 'customer';
    if (isAdminGrant && resolvedRole !== 'admin') {
      try {
        await updateDoc(userRef, {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
        resolvedRole = 'admin';
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
      }
    }

    return {
      id: fbUser.uid,
      uid: fbUser.uid,
      fullName: String(existingData.fullName || displayName),
      email: String(existingData.email || email),
      role: resolvedRole,
      companyName:
        typeof existingData.companyName === 'string' ? existingData.companyName : undefined,
      companySlug:
        typeof existingData.companySlug === 'string' && isValidCompanySlug(existingData.companySlug)
          ? existingData.companySlug
          : undefined,
      companyDescription:
        typeof existingData.companyDescription === 'string'
          ? existingData.companyDescription
          : undefined,
      createdAt: timestampToIso(existingData.createdAt),
      updatedAt: timestampToIso(existingData.updatedAt),
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setCurrentUser(null);
        setBookings([]);
        setUsers([]);
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await syncUserProfile(fbUser);
        setCurrentUser(profile);
      } catch (err) {
        const errorObj = err instanceof Error ? err : new Error(String(err));
        setFatalError(errorObj);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [syncUserProfile]);

  // Seed helper (Admin only)
  const seedDemoDataInternal = useCallback(
    async (adminUser: User, silent = false): Promise<ActionResult> => {
      try {
        const companyBatch = writeBatch(db);
        for (const c of SEED_COMPANIES) {
          companyBatch.set(doc(db, 'companies', c.slug), {
            slug: c.slug,
            ownerId: adminUser.uid,
            companyName: c.companyName,
            description: c.description,
            status: c.status || 'active',
            isSample: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await companyBatch.commit();

        const venueBatch = writeBatch(db);
        for (const v of SEED_VENUES) {
          const companyName = v.companyName || DEFAULT_COMPANY_NAME;
          const companySlug = v.companySlug || slugifyCompanyName(companyName);
          venueBatch.set(doc(db, 'venues', v.id), {
            id: v.id,
            ownerId: adminUser.uid,
            companyName,
            companySlug,
            name: v.name,
            venueType: v.venueType,
            location: v.location,
            capacity: v.capacity,
            basePrice: v.basePrice,
            description: v.description,
            amenities: v.amenities,
            imageUrl: v.imageUrl || VENUE_TYPE_IMAGES[v.venueType],
            galleryUrls: normalizeGalleryUrls(
              v.galleryUrls,
              v.imageUrl || VENUE_TYPE_IMAGES[v.venueType]
            ),
            status: v.status,
            isSample: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await venueBatch.commit();

        const bookingsBatch = writeBatch(db);
        const sampleBookings = buildSeedBookings(adminUser.uid, adminUser.fullName, adminUser.email);
        for (const b of sampleBookings) {
          bookingsBatch.set(doc(db, 'bookings', b.id), {
            id: b.id,
            venueId: b.venueId,
            venueOwnerId: adminUser.uid,
            userId: b.userId,
            customerName: b.customerName,
            customerEmail: b.customerEmail,
            eventDate: b.eventDate,
            startTime: b.startTime,
            endTime: b.endTime,
            eventType: b.eventType,
            guestCount: b.guestCount,
            notes: b.notes,
            status: b.status,
            decisionNote: b.decisionNote || '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            history: b.history,
          });
        }
        for (const slot of SEED_CONFIRMED_SLOTS) {
          bookingsBatch.set(doc(db, 'confirmedSlots', slot.bookingId), {
            bookingId: slot.bookingId,
            venueId: slot.venueId,
            venueOwnerId: adminUser.uid,
            eventDate: slot.eventDate,
            startTime: slot.startTime,
            endTime: slot.endTime,
            status: 'confirmed',
            createdAt: serverTimestamp(),
          });
        }
        await bookingsBatch.commit();

        if (!silent) {
          addFlash('success', 'Sample Venueora listings, company profiles, and schedule slots saved to Firestore.');
        }
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.WRITE, 'venues');
      }
    },
    [addFlash, runWithFirestoreBoundary]
  );

  // Auto-seed once if admin signs in and Firestore venues collection is empty,
  // and backfill legacy venues/companies/bookings/confirmedSlots with ownerId, companyName, companySlug, venueOwnerId
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'admin' || autoSeedAttemptedRef.current) return;
    autoSeedAttemptedRef.current = true;
    (async () => {
      try {
        const venuesSnap = await getDocs(collection(db, 'venues'));
        if (venuesSnap.empty) {
          await seedDemoDataInternal(currentUser, true);
          return;
        }

        const venueOwnerMap = new Map<string, string>();
        const legacyVenues = venuesSnap.docs.filter((d) => {
          const data = d.data();
          const vId = String(data.id || d.id);
          const owner = typeof data.ownerId === 'string' && data.ownerId ? data.ownerId : currentUser.uid;
          venueOwnerMap.set(vId, owner);
          return !data.ownerId || !data.companyName || !data.companySlug;
        });

        if (legacyVenues.length > 0) {
          const vBatch = writeBatch(db);
          for (const d of legacyVenues) {
            const data = d.data();
            const vId = String(data.id || d.id);
            const seedMatch = SEED_VENUES.find((sv) => sv.id === vId);
            const resolvedCompanyName =
              typeof data.companyName === 'string' && data.companyName
                ? data.companyName
                : seedMatch?.companyName || DEFAULT_COMPANY_NAME;
            const resolvedSlug =
              typeof data.companySlug === 'string' && isValidCompanySlug(data.companySlug)
                ? data.companySlug
                : seedMatch?.companySlug || slugifyCompanyName(resolvedCompanyName);
            vBatch.update(d.ref, {
              ownerId: typeof data.ownerId === 'string' && data.ownerId ? data.ownerId : currentUser.uid,
              companyName: resolvedCompanyName,
              companySlug: resolvedSlug,
              updatedAt: serverTimestamp(),
            });
          }
          await vBatch.commit();
        }

        const companiesSnap = await getDocs(collection(db, 'companies'));
        if (companiesSnap.empty) {
          const cBatch = writeBatch(db);
          const seenSlugs = new Set<string>();
          for (const sc of SEED_COMPANIES) {
            seenSlugs.add(sc.slug);
            cBatch.set(doc(db, 'companies', sc.slug), {
              slug: sc.slug,
              ownerId: currentUser.uid,
              companyName: sc.companyName,
              description: sc.description,
              status: sc.status || 'active',
              isSample: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const d of venuesSnap.docs) {
            const data = d.data();
            const cName = String(data.companyName || DEFAULT_COMPANY_NAME);
            const cSlug =
              typeof data.companySlug === 'string' && isValidCompanySlug(data.companySlug)
                ? data.companySlug
                : slugifyCompanyName(cName);
            if (!seenSlugs.has(cSlug)) {
              seenSlugs.add(cSlug);
              cBatch.set(doc(db, 'companies', cSlug), {
                slug: cSlug,
                ownerId: typeof data.ownerId === 'string' && data.ownerId ? data.ownerId : currentUser.uid,
                companyName: cName,
                description: '',
                status: 'active',
                isSample: Boolean(data.isSample),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
          await cBatch.commit();
        } else {
          const legacyCompanies = companiesSnap.docs.filter((d) => !d.data().status);
          if (legacyCompanies.length > 0) {
            const cFixBatch = writeBatch(db);
            for (const d of legacyCompanies) {
              cFixBatch.update(d.ref, {
                status: 'active',
                updatedAt: serverTimestamp(),
              });
            }
            await cFixBatch.commit();
          }
        }

        const bookingsSnap = await getDocs(collection(db, 'bookings'));
        const legacyBookings = bookingsSnap.docs.filter((d) => !d.data().venueOwnerId);
        if (legacyBookings.length > 0) {
          const bBatch = writeBatch(db);
          for (const d of legacyBookings) {
            const vId = String(d.data().venueId || '');
            bBatch.update(d.ref, {
              venueOwnerId: venueOwnerMap.get(vId) || currentUser.uid,
              updatedAt: serverTimestamp(),
            });
          }
          await bBatch.commit();
        }

        const slotsSnap = await getDocs(collection(db, 'confirmedSlots'));
        const legacySlots = slotsSnap.docs.filter(
          (d) => !d.data().venueOwnerId || d.data().status !== 'confirmed'
        );
        if (legacySlots.length > 0) {
          const sBatch = writeBatch(db);
          for (const d of legacySlots) {
            const vId = String(d.data().venueId || '');
            sBatch.update(d.ref, {
              venueOwnerId:
                typeof d.data().venueOwnerId === 'string' && d.data().venueOwnerId
                  ? d.data().venueOwnerId
                  : venueOwnerMap.get(vId) || currentUser.uid,
              status: 'confirmed',
            });
          }
          await sBatch.commit();
        }
      } catch {
        // Handled cleanly if rules reject
      }
    })();
  }, [currentUser, seedDemoDataInternal]);

  // Public + Role-scoped Venues listener
  // - Admin: all venues
  // - Signed-in non-admin: merge active venues + venues owned by current user (including inactive drafts)
  // - Unauthenticated: active venues only
  useEffect(() => {
    if (authLoading) return;
    const isAdmin = currentUser?.role === 'admin';

    if (isAdmin) {
      const unsub = onSnapshot(
        collection(db, 'venues'),
        (snapshot) => {
          const list = snapshot.docs.map((d) => mapVenueDoc(d.id, d.data()));
          setDbVenues(list);
          setVenuesFromDb(list.length > 0);
        },
        (error) => {
          runWithFirestoreBoundary(error, OperationType.LIST, 'venues');
        }
      );
      return () => unsub();
    }

    const activeMap = new Map<string, Venue>();
    const ownedMap = new Map<string, Venue>();

    const commitMerged = () => {
      const merged = new Map<string, Venue>(activeMap);
      ownedMap.forEach((v, id) => merged.set(id, v));
      const list = Array.from(merged.values());
      setDbVenues(list);
      setVenuesFromDb(list.length > 0);
    };

    const unsubActive = onSnapshot(
      query(collection(db, 'venues'), where('status', '==', 'active')),
      (snapshot) => {
        activeMap.clear();
        for (const d of snapshot.docs) {
          const v = mapVenueDoc(d.id, d.data());
          activeMap.set(v.id, v);
        }
        commitMerged();
      },
      (error) => {
        runWithFirestoreBoundary(error, OperationType.LIST, 'venues');
      }
    );

    let unsubOwned: (() => void) | undefined;
    if (firebaseUser) {
      unsubOwned = onSnapshot(
        query(collection(db, 'venues'), where('ownerId', '==', firebaseUser.uid)),
        (snapshot) => {
          ownedMap.clear();
          for (const d of snapshot.docs) {
            const v = mapVenueDoc(d.id, d.data());
            ownedMap.set(v.id, v);
          }
          commitMerged();
        },
        (error) => {
          runWithFirestoreBoundary(error, OperationType.LIST, 'venues');
        }
      );
    }

    return () => {
      unsubActive();
      unsubOwned?.();
    };
  }, [authLoading, currentUser?.role, firebaseUser, runWithFirestoreBoundary]);

  // Public + Role-scoped Companies listener (non-PII company storefronts keyed by slug)
  // - Admin: all companies
  // - Signed-in non-admin: merge active companies + companies owned by current user
  // - Unauthenticated: active companies only
  useEffect(() => {
    if (authLoading) return;
    const isAdmin = currentUser?.role === 'admin';

    if (isAdmin) {
      const unsub = onSnapshot(
        collection(db, 'companies'),
        (snapshot) => {
          setDbCompanies(snapshot.docs.map((d) => mapCompanyDoc(d.id, d.data())));
        },
        (error) => {
          runWithFirestoreBoundary(error, OperationType.LIST, 'companies');
        }
      );
      return () => unsub();
    }

    const activeMap = new Map<string, CompanyProfile>();
    const ownedMap = new Map<string, CompanyProfile>();

    const commitMerged = () => {
      const merged = new Map<string, CompanyProfile>(activeMap);
      ownedMap.forEach((c, slug) => merged.set(slug, c));
      setDbCompanies(Array.from(merged.values()));
    };

    const unsubActive = onSnapshot(
      query(collection(db, 'companies'), where('status', '==', 'active')),
      (snapshot) => {
        activeMap.clear();
        for (const d of snapshot.docs) {
          const c = mapCompanyDoc(d.id, d.data());
          activeMap.set(c.slug, c);
        }
        commitMerged();
      },
      (error) => {
        runWithFirestoreBoundary(error, OperationType.LIST, 'companies');
      }
    );

    let unsubOwned: (() => void) | undefined;
    if (firebaseUser) {
      unsubOwned = onSnapshot(
        query(collection(db, 'companies'), where('ownerId', '==', firebaseUser.uid)),
        (snapshot) => {
          ownedMap.clear();
          for (const d of snapshot.docs) {
            const c = mapCompanyDoc(d.id, d.data());
            ownedMap.set(c.slug, c);
          }
          commitMerged();
        },
        (error) => {
          runWithFirestoreBoundary(error, OperationType.LIST, 'companies');
        }
      );
    }

    return () => {
      unsubActive();
      unsubOwned?.();
    };
  }, [authLoading, currentUser?.role, firebaseUser, runWithFirestoreBoundary]);

  // Public + Role-scoped Confirmed Slots listener (non-PII schedule intervals)
  useEffect(() => {
    if (authLoading) return;
    const isAdmin = currentUser?.role === 'admin';
    const slotsQuery = isAdmin
      ? collection(db, 'confirmedSlots')
      : query(collection(db, 'confirmedSlots'), where('status', '==', 'confirmed'));
    const unsub = onSnapshot(
      slotsQuery,
      (snapshot) => {
        const list: ConfirmedSlot[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            bookingId: String(data.bookingId || d.id),
            venueId: String(data.venueId || ''),
            venueOwnerId: String(data.venueOwnerId || ''),
            eventDate: String(data.eventDate || ''),
            startTime: String(data.startTime || ''),
            endTime: String(data.endTime || ''),
            status: 'confirmed',
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setDbConfirmedSlots(list);
      },
      (error) => {
        runWithFirestoreBoundary(error, OperationType.LIST, 'confirmedSlots');
      }
    );
    return () => unsub();
  }, [authLoading, currentUser?.role, runWithFirestoreBoundary]);

  // Authenticated Bookings listener:
  // - Admin: all bookings
  // - Customer / Venue Company: merge bookings submitted by me (userId) + incoming requests for my venues (venueOwnerId)
  useEffect(() => {
    if (authLoading || !firebaseUser || !currentUser) {
      setBookings([]);
      return;
    }

    if (currentUser.role === 'admin') {
      const unsub = onSnapshot(
        collection(db, 'bookings'),
        (snapshot) => {
          setBookings(snapshot.docs.map((d) => mapBookingDoc(d.id, d.data())));
        },
        (error) => {
          runWithFirestoreBoundary(error, OperationType.LIST, 'bookings');
        }
      );
      return () => unsub();
    }

    const myRequestsMap = new Map<string, Booking>();
    const incomingHostMap = new Map<string, Booking>();

    const commitMerged = () => {
      const merged = new Map<string, Booking>(myRequestsMap);
      incomingHostMap.forEach((b, id) => merged.set(id, b));
      setBookings(Array.from(merged.values()));
    };

    const unsubMine = onSnapshot(
      query(collection(db, 'bookings'), where('userId', '==', firebaseUser.uid)),
      (snapshot) => {
        myRequestsMap.clear();
        for (const d of snapshot.docs) {
          const b = mapBookingDoc(d.id, d.data());
          myRequestsMap.set(b.id, b);
        }
        commitMerged();
      },
      (error) => {
        runWithFirestoreBoundary(error, OperationType.LIST, 'bookings');
      }
    );

    const unsubIncoming = onSnapshot(
      query(collection(db, 'bookings'), where('venueOwnerId', '==', firebaseUser.uid)),
      (snapshot) => {
        incomingHostMap.clear();
        for (const d of snapshot.docs) {
          const b = mapBookingDoc(d.id, d.data());
          incomingHostMap.set(b.id, b);
        }
        commitMerged();
      },
      (error) => {
        runWithFirestoreBoundary(error, OperationType.LIST, 'bookings');
      }
    );

    return () => {
      unsubMine();
      unsubIncoming();
    };
  }, [authLoading, firebaseUser, currentUser, runWithFirestoreBoundary]);

  // Admin-only Users listener
  useEffect(() => {
    if (authLoading || !currentUser || currentUser.role !== 'admin') {
      setUsers(currentUser ? [currentUser] : []);
      return;
    }

    const unsub = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const list: User[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.uid || d.id),
            uid: String(data.uid || d.id),
            fullName: String(data.fullName || ''),
            email: String(data.email || ''),
            role: (data.role as UserRole) || 'customer',
            companyName: typeof data.companyName === 'string' ? data.companyName : undefined,
            companySlug:
              typeof data.companySlug === 'string' && isValidCompanySlug(data.companySlug)
                ? data.companySlug
                : undefined,
            companyDescription:
              typeof data.companyDescription === 'string' ? data.companyDescription : undefined,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        setUsers(list);
      },
      (error) => {
        runWithFirestoreBoundary(error, OperationType.LIST, 'users');
      }
    );

    return () => unsub();
  }, [authLoading, currentUser, runWithFirestoreBoundary]);

  const venues = venuesFromDb ? dbVenues : SEED_VENUES;
  const confirmedSlots = venuesFromDb ? dbConfirmedSlots : SEED_CONFIRMED_SLOTS;

  const companies = useMemo(() => {
    const map = new Map<string, CompanyProfile>();
    if (!venuesFromDb) {
      for (const c of SEED_COMPANIES) {
        map.set(c.slug, c);
      }
    }
    for (const c of dbCompanies) {
      map.set(c.slug, c);
    }
    for (const v of venues) {
      if (v.status !== 'active') continue;
      const slug = getVenueCompanySlug(v);
      if (!map.has(slug)) {
        map.set(slug, {
          slug,
          ownerId: v.ownerId,
          companyName: v.companyName || DEFAULT_COMPANY_NAME,
          description: '',
          status: 'active',
          isSample: Boolean(v.isSample),
          createdAt: v.createdAt,
          updatedAt: v.updatedAt,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.companyName.localeCompare(b.companyName));
  }, [dbCompanies, venues, venuesFromDb]);

  const signInWithGoogle = useCallback(async (): Promise<ActionResult<User>> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await syncUserProfile(cred.user);
      setCurrentUser(profile);
      addFlash('success', `Signed in as ${profile.fullName}.`);
      return { ok: true, data: profile };
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before completing.'
          : err instanceof Error
          ? err.message
          : 'Could not complete Google sign-in.';
      return { ok: false, error: message };
    }
  }, [syncUserProfile, addFlash]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setCurrentUser(null);
    addFlash('info', 'You have been signed out.');
    navigate('/');
  }, [addFlash, navigate]);

  const claimOrSyncCompanyDoc = useCallback(
    async (
      ownerId: string,
      desiredSlug: string,
      companyName: string,
      description: string,
      previousSlug?: string
    ): Promise<ActionResult> => {
      const targetRef = doc(db, 'companies', desiredSlug);
      try {
        const existingSnap = await getDoc(targetRef);
        if (existingSnap.exists()) {
          const data = existingSnap.data();
          if (data.ownerId !== ownerId) {
            return {
              ok: false,
              error: `The personalized URL “/companies/${desiredSlug}” is already claimed by another venue company. Please pick a different handle.`,
            };
          }
          await updateDoc(targetRef, {
            companyName,
            description,
            status: (data.status as VenueStatus) || 'active',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(targetRef, {
            slug: desiredSlug,
            ownerId,
            companyName,
            description,
            status: 'active',
            isSample: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (previousSlug && previousSlug !== desiredSlug && isValidCompanySlug(previousSlug)) {
          const prevRef = doc(db, 'companies', previousSlug);
          const prevSnap = await getDoc(prevRef);
          if (prevSnap.exists() && prevSnap.data().ownerId === ownerId && !prevSnap.data().isSample) {
            await deleteDoc(prevRef);
          }

          const ownedVenuesSnap = await getDocs(
            query(collection(db, 'venues'), where('ownerId', '==', ownerId))
          );
          const venuesToMigrate = ownedVenuesSnap.docs.filter((d) => {
            const vData = d.data();
            return !vData.isSample && (!vData.companySlug || vData.companySlug === previousSlug);
          });
          if (venuesToMigrate.length > 0) {
            const batch = writeBatch(db);
            for (const vd of venuesToMigrate) {
              batch.update(vd.ref, {
                companyName,
                companySlug: desiredSlug,
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }
        }
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.WRITE, `companies/${desiredSlug}`);
      }
    },
    [runWithFirestoreBoundary]
  );

  const updateProfile = useCallback(
    async (
      fullName: string,
      companyName?: string,
      companyDescription?: string,
      companySlug?: string
    ): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'You must be signed in.' };
      }
      const cleanName = fullName.trim();
      if (cleanName.length < 2 || cleanName.length > 120) {
        return { ok: false, error: 'Full name must be between 2 and 120 characters.' };
      }

      const payload: Record<string, unknown> = {
        fullName: cleanName,
        updatedAt: serverTimestamp(),
      };

      let nextCompanyName = currentUser.companyName;
      let nextCompanySlug = currentUser.companySlug;
      let nextCompanyDesc = currentUser.companyDescription;

      if (companyName !== undefined) {
        const cleanCompany = companyName.trim();
        if (currentUser.role === 'company' && cleanCompany.length < 2) {
          return { ok: false, error: 'Company name must be at least 2 characters.' };
        }
        if (cleanCompany.length > 120) {
          return { ok: false, error: 'Company name must be 120 characters or fewer.' };
        }
        if (cleanCompany.length > 0) {
          payload.companyName = cleanCompany;
          nextCompanyName = cleanCompany;
        }
      }

      if (companyDescription !== undefined) {
        const cleanDesc = companyDescription.trim().slice(0, 400);
        payload.companyDescription = cleanDesc;
        nextCompanyDesc = cleanDesc;
      }

      const shouldResolveSlug =
        companySlug !== undefined || (currentUser.role === 'company' && Boolean(nextCompanyName));

      if (shouldResolveSlug) {
        const rawSlug =
          companySlug !== undefined && companySlug.trim().length > 0
            ? companySlug.trim().toLowerCase()
            : currentUser.companySlug || (nextCompanyName ? slugifyCompanyName(nextCompanyName) : '');
        if (rawSlug) {
          if (!isValidCompanySlug(rawSlug)) {
            return {
              ok: false,
              error:
                'Personalized URL handle must be 2–80 characters using lowercase letters, numbers, and single hyphens.',
            };
          }
          nextCompanySlug = rawSlug;
          payload.companySlug = rawSlug;
        }
      }

      if (
        (currentUser.role === 'company' || currentUser.role === 'admin') &&
        nextCompanyName &&
        nextCompanySlug
      ) {
        const syncRes = await claimOrSyncCompanyDoc(
          currentUser.uid,
          nextCompanySlug,
          nextCompanyName,
          nextCompanyDesc || '',
          currentUser.companySlug
        );
        if (!syncRes.ok) {
          return syncRes;
        }
      }

      const path = `users/${currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), payload);
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                fullName: cleanName,
                companyName: nextCompanyName,
                companySlug: nextCompanySlug,
                companyDescription: nextCompanyDesc,
              }
            : prev
        );
        addFlash('success', 'Your profile details have been updated.');
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, claimOrSyncCompanyDoc, addFlash, runWithFirestoreBoundary]
  );

  const becomeVenueCompany = useCallback(
    async (
      companyName: string,
      companyDescription = '',
      companySlug?: string
    ): Promise<ActionResult<User>> => {
      if (!currentUser) {
        return { ok: false, error: 'Please sign in first.' };
      }
      const cleanCompany = companyName.trim();
      if (cleanCompany.length < 2 || cleanCompany.length > 120) {
        return { ok: false, error: 'Company name must be between 2 and 120 characters.' };
      }
      const desiredSlug =
        companySlug && companySlug.trim().length > 0
          ? companySlug.trim().toLowerCase()
          : slugifyCompanyName(cleanCompany);
      if (!isValidCompanySlug(desiredSlug)) {
        return {
          ok: false,
          error:
            'Personalized URL handle must be 2–80 characters using lowercase letters, numbers, and single hyphens.',
        };
      }

      const cleanDesc = companyDescription.trim().slice(0, 400);
      const nextRole: UserRole = currentUser.role === 'admin' ? 'admin' : 'company';

      const syncRes = await claimOrSyncCompanyDoc(
        currentUser.uid,
        desiredSlug,
        cleanCompany,
        cleanDesc,
        currentUser.companySlug
      );
      if (!syncRes.ok) {
        return { ok: false, error: syncRes.error };
      }

      const path = `users/${currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          role: nextRole,
          companyName: cleanCompany,
          companySlug: desiredSlug,
          companyDescription: cleanDesc,
          updatedAt: serverTimestamp(),
        });
        const updatedUser: User = {
          ...currentUser,
          role: nextRole,
          companyName: cleanCompany,
          companySlug: desiredSlug,
          companyDescription: cleanDesc,
        };
        setCurrentUser(updatedUser);
        addFlash('success', `Venue Partner workspace enabled for ${cleanCompany}.`);
        return { ok: true, data: updatedUser };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, claimOrSyncCompanyDoc, addFlash, runWithFirestoreBoundary]
  );

  const createBooking = useCallback(
    async (input: BookingInput): Promise<ActionResult<Booking>> => {
      if (!currentUser) {
        return { ok: false, error: 'Please sign in to submit a booking request.' };
      }
      const venue = venues.find((v) => v.id === input.venueId);
      if (!venue || venue.status !== 'active') {
        return { ok: false, error: 'This venue is not currently accepting booking requests.' };
      }
      if (!venuesFromDb) {
        return {
          ok: false,
          error:
            'Venues have not been initialized in Firestore yet. Sign in as an administrator once to seed the venue catalog, or list a venue in the Host Portal.',
        };
      }
      if (!input.eventDate) {
        return { ok: false, error: 'Please select an event date.' };
      }
      const startMins = parseTimeToMinutes(input.startTime);
      const endMins = parseTimeToMinutes(input.endTime);
      if (Number.isNaN(startMins) || Number.isNaN(endMins)) {
        return { ok: false, error: 'Please provide valid start and end times.' };
      }
      if (endMins < startMins + 30) {
        return { ok: false, error: 'End time must be at least 30 minutes after start time.' };
      }
      if (!Number.isFinite(input.guestCount) || input.guestCount < 1) {
        return { ok: false, error: 'Expected guests must be at least 1.' };
      }
      if (input.guestCount > venue.capacity) {
        return {
          ok: false,
          error: `Expected guests (${input.guestCount}) cannot exceed this venue's capacity of ${venue.capacity}.`,
        };
      }
      const conflicts = findConflictingConfirmedSlots(
        confirmedSlots,
        venue.id,
        input.eventDate,
        input.startTime,
        input.endTime
      );
      if (conflicts.length > 0) {
        const c = conflicts[0];
        return {
          ok: false,
          error: `Selected time conflicts with an already-confirmed booking (${c.startTime}–${c.endTime}) on that date.`,
        };
      }

      const id = makeCleanId('bk');
      const ts = nowIsoLocal();
      const venueOwnerId = venue.ownerId || currentUser.uid;
      const history = [
        {
          status: 'pending' as const,
          label: 'Request submitted',
          timestamp: ts,
          actorName: currentUser.fullName,
        },
      ];
      const cleanNotes = input.notes.trim().slice(0, 1000);
      const path = `bookings/${id}`;
      try {
        await setDoc(doc(db, 'bookings', id), {
          id,
          venueId: venue.id,
          venueOwnerId,
          userId: currentUser.uid,
          customerName: currentUser.fullName.slice(0, 120),
          customerEmail: currentUser.email.slice(0, 255),
          eventDate: input.eventDate,
          startTime: input.startTime,
          endTime: input.endTime,
          eventType: input.eventType,
          guestCount: Math.round(input.guestCount),
          notes: cleanNotes,
          status: 'pending',
          decisionNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          history,
        });
        const created: Booking = {
          id,
          venueId: venue.id,
          venueOwnerId,
          userId: currentUser.uid,
          customerName: currentUser.fullName,
          customerEmail: currentUser.email,
          eventDate: input.eventDate,
          startTime: input.startTime,
          endTime: input.endTime,
          eventType: input.eventType,
          guestCount: Math.round(input.guestCount),
          notes: cleanNotes,
          status: 'pending',
          decisionNote: '',
          createdAt: ts,
          updatedAt: ts,
          history,
        };
        addFlash(
          'success',
          `Booking request #${created.id} for ${venue.name} has been submitted with status Pending.`
        );
        return { ok: true, data: created };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.CREATE, path);
      }
    },
    [currentUser, venues, venuesFromDb, confirmedSlots, addFlash, runWithFirestoreBoundary]
  );

  const cancelOwnBooking = useCallback(
    async (bookingId: string): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking || (booking.userId !== currentUser.uid && currentUser.role !== 'admin')) {
        return { ok: false, error: 'Booking not found.' };
      }
      if (booking.status !== 'pending') {
        return { ok: false, error: 'Only pending booking requests can be cancelled by customers.' };
      }
      const ts = nowIsoLocal();
      const nextHistory = [
        ...booking.history,
        {
          status: 'cancelled' as const,
          label: 'Cancelled by customer',
          timestamp: ts,
          actorName: currentUser.fullName,
        },
      ].slice(-10);

      const path = `bookings/${bookingId}`;
      try {
        await updateDoc(doc(db, 'bookings', bookingId), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
          history: nextHistory,
        });
        addFlash('info', `Booking request #${bookingId} has been cancelled.`);
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, bookings, addFlash, runWithFirestoreBoundary]
  );

  const confirmBooking = useCallback(
    async (bookingId: string, decisionNote?: string): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) {
        return { ok: false, error: 'Booking not found.' };
      }
      const canManage =
        currentUser.role === 'admin' || booking.venueOwnerId === currentUser.uid;
      if (!canManage) {
        return { ok: false, error: 'You do not have permission to manage this venue booking.' };
      }
      if (booking.status !== 'pending') {
        return { ok: false, error: 'Only pending requests can be confirmed.' };
      }
      const conflicts = findConflictingConfirmedSlots(
        confirmedSlots,
        booking.venueId,
        booking.eventDate,
        booking.startTime,
        booking.endTime,
        booking.id
      );
      if (conflicts.length > 0) {
        const c = conflicts[0];
        const msg = `Cannot confirm booking #${booking.id}: overlaps with confirmed booking #${c.bookingId} (${c.startTime}–${c.endTime}).`;
        addFlash('danger', msg);
        return { ok: false, error: msg };
      }

      const ts = nowIsoLocal();
      const note = (decisionNote?.trim() || booking.decisionNote || '').slice(0, 1000);
      const nextHistory = [
        ...booking.history,
        {
          status: 'confirmed' as const,
          label: 'Booking confirmed',
          timestamp: ts,
          actorName: currentUser.companyName || currentUser.fullName,
          ...(note ? { note } : {}),
        },
      ].slice(-10);

      const venueOwnerId = booking.venueOwnerId || currentUser.uid;
      const path = `bookings/${bookingId}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'bookings', bookingId), {
          status: 'confirmed',
          decisionNote: note,
          updatedAt: serverTimestamp(),
          history: nextHistory,
        });
        batch.set(doc(db, 'confirmedSlots', bookingId), {
          bookingId,
          venueId: booking.venueId,
          venueOwnerId,
          eventDate: booking.eventDate,
          startTime: booking.startTime,
          endTime: booking.endTime,
          status: 'confirmed',
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        addFlash('success', `Booking #${bookingId} is now Confirmed.`);
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, bookings, confirmedSlots, addFlash, runWithFirestoreBoundary]
  );

  const rejectBooking = useCallback(
    async (bookingId: string, decisionNote?: string): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) {
        return { ok: false, error: 'Booking not found.' };
      }
      const canManage =
        currentUser.role === 'admin' || booking.venueOwnerId === currentUser.uid;
      if (!canManage) {
        return { ok: false, error: 'You do not have permission to manage this venue booking.' };
      }
      if (booking.status !== 'pending') {
        return { ok: false, error: 'Only pending requests can be rejected.' };
      }
      const ts = nowIsoLocal();
      const note = (decisionNote?.trim() || booking.decisionNote || '').slice(0, 1000);
      const nextHistory = [
        ...booking.history,
        {
          status: 'rejected' as const,
          label: 'Request rejected',
          timestamp: ts,
          actorName: currentUser.companyName || currentUser.fullName,
          ...(note ? { note } : {}),
        },
      ].slice(-10);

      const path = `bookings/${bookingId}`;
      try {
        await updateDoc(doc(db, 'bookings', bookingId), {
          status: 'rejected',
          decisionNote: note,
          updatedAt: serverTimestamp(),
          history: nextHistory,
        });
        addFlash('warning', `Booking #${bookingId} has been rejected.`);
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, bookings, addFlash, runWithFirestoreBoundary]
  );

  const adminCancelBooking = useCallback(
    async (bookingId: string, decisionNote?: string): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) {
        return { ok: false, error: 'Booking not found.' };
      }
      const canManage =
        currentUser.role === 'admin' || booking.venueOwnerId === currentUser.uid;
      if (!canManage) {
        return { ok: false, error: 'You do not have permission to manage this venue booking.' };
      }
      if (booking.status !== 'confirmed' && booking.status !== 'pending') {
        return { ok: false, error: 'Only pending or confirmed bookings can be cancelled.' };
      }
      const ts = nowIsoLocal();
      const note = (decisionNote?.trim() || booking.decisionNote || '').slice(0, 1000);
      const actorLabel =
        currentUser.role === 'admin' && booking.venueOwnerId !== currentUser.uid
          ? 'Cancelled by administrator'
          : 'Cancelled by venue host';
      const nextHistory = [
        ...booking.history,
        {
          status: 'cancelled' as const,
          label: actorLabel,
          timestamp: ts,
          actorName: currentUser.companyName || currentUser.fullName,
          ...(note ? { note } : {}),
        },
      ].slice(-10);

      const path = `bookings/${bookingId}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'bookings', bookingId), {
          status: 'cancelled',
          decisionNote: note,
          updatedAt: serverTimestamp(),
          history: nextHistory,
        });
        if (booking.status === 'confirmed') {
          batch.delete(doc(db, 'confirmedSlots', bookingId));
        }
        await batch.commit();
        addFlash('info', `Booking #${bookingId} has been cancelled.`);
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, bookings, addFlash, runWithFirestoreBoundary]
  );

  const createVenue = useCallback(
    async (input: VenueInput): Promise<ActionResult<Venue>> => {
      if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'company')) {
        return {
          ok: false,
          error: 'Register a Venue Partner company profile before uploading a venue.',
        };
      }
      const name = input.name.trim().slice(0, 160);
      const companyName = (
        input.companyName?.trim() ||
        currentUser.companyName ||
        currentUser.fullName
      ).slice(0, 120);
      const location = input.location.trim().slice(0, 240);
      const description = input.description.trim().slice(0, 2000);
      if (name.length < 2 || location.length < 2) {
        return { ok: false, error: 'Please provide a venue name and location.' };
      }
      if (companyName.length < 1) {
        return { ok: false, error: 'Please provide your company or venue operator name.' };
      }
      if (description.length < 10) {
        return { ok: false, error: 'Please provide a venue description of at least 10 characters.' };
      }
      if (!Number.isFinite(input.capacity) || input.capacity < 1) {
        return { ok: false, error: 'Capacity must be at least 1.' };
      }
      if (!Number.isFinite(input.basePrice) || input.basePrice < 0) {
        return { ok: false, error: 'Base price must be zero or higher.' };
      }
      const galleryUrls = normalizeGalleryUrls(input.galleryUrls, input.imageUrl);
      const rawImage = galleryUrls[0] || input.imageUrl?.trim() || VENUE_TYPE_IMAGES[input.venueType];
      if (rawImage.length > 295_000) {
        return {
          ok: false,
          error: 'Uploaded image exceeds size limits. Please choose a smaller photo or an image URL.',
        };
      }

      const id = makeCleanId('venue');
      const amenities = input.amenities
        .slice(0, 20)
        .map((a) => a.trim().slice(0, 80))
        .filter(Boolean);
      const resolvedSlug =
        input.companySlug && isValidCompanySlug(input.companySlug)
          ? input.companySlug
          : currentUser.companySlug &&
            currentUser.companyName &&
            companyName === currentUser.companyName
          ? currentUser.companySlug
          : slugifyCompanyName(companyName);
      const ts = nowIsoLocal();
      const path = `venues/${id}`;
      try {
        const companyRef = doc(db, 'companies', resolvedSlug);
        const companySnap = await getDoc(companyRef);
        if (!companySnap.exists()) {
          await setDoc(companyRef, {
            slug: resolvedSlug,
            ownerId: currentUser.uid,
            companyName,
            description: currentUser.companyDescription || '',
            status: 'active',
            isSample: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await setDoc(doc(db, 'venues', id), {
          id,
          ownerId: currentUser.uid,
          companyName,
          companySlug: resolvedSlug,
          name,
          venueType: input.venueType,
          location,
          capacity: Math.round(input.capacity),
          basePrice: Number(input.basePrice),
          description,
          amenities,
          imageUrl: rawImage,
          galleryUrls,
          status: input.status,
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: Venue = {
          id,
          ownerId: currentUser.uid,
          companyName,
          companySlug: resolvedSlug,
          name,
          venueType: input.venueType,
          location,
          capacity: Math.round(input.capacity),
          basePrice: Number(input.basePrice),
          description,
          amenities,
          imageUrl: rawImage,
          galleryUrls,
          status: input.status,
          isSample: false,
          createdAt: ts,
        };
        addFlash('success', `Venue “${created.name}” has been published.`);
        return { ok: true, data: created };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.CREATE, path);
      }
    },
    [currentUser, addFlash, runWithFirestoreBoundary]
  );

  const updateVenue = useCallback(
    async (venueId: string, input: VenueInput): Promise<ActionResult<Venue>> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const existing = venues.find((v) => v.id === venueId);
      if (!existing) {
        return { ok: false, error: 'Venue not found.' };
      }
      if (currentUser.role !== 'admin' && existing.ownerId !== currentUser.uid) {
        return { ok: false, error: 'You can only edit venues belonging to your company.' };
      }

      const name = input.name.trim().slice(0, 160);
      const companyName = (
        input.companyName?.trim() ||
        existing.companyName ||
        currentUser.companyName ||
        DEFAULT_COMPANY_NAME
      ).slice(0, 120);
      const companySlug =
        input.companySlug && isValidCompanySlug(input.companySlug)
          ? input.companySlug
          : companyName !== existing.companyName
          ? slugifyCompanyName(companyName)
          : existing.companySlug || slugifyCompanyName(companyName);
      const location = input.location.trim().slice(0, 240);
      const description = input.description.trim().slice(0, 2000);
      const amenities = input.amenities
        .slice(0, 20)
        .map((a) => a.trim().slice(0, 80))
        .filter(Boolean);
      const galleryUrls =
        input.galleryUrls !== undefined
          ? normalizeGalleryUrls(input.galleryUrls, input.imageUrl)
          : normalizeGalleryUrls(existing.galleryUrls, input.imageUrl || existing.imageUrl);
      const imageUrl =
        galleryUrls[0] ||
        input.imageUrl?.trim() ||
        VENUE_TYPE_IMAGES[input.venueType];
      if (imageUrl.length > 295_000) {
        return {
          ok: false,
          error: 'Uploaded image exceeds size limits. Please choose a smaller photo or an image URL.',
        };
      }

      const path = `venues/${venueId}`;
      try {
        await updateDoc(doc(db, 'venues', venueId), {
          companyName,
          companySlug,
          name,
          venueType: input.venueType,
          location,
          capacity: Math.round(input.capacity),
          basePrice: Number(input.basePrice),
          description,
          amenities,
          imageUrl,
          galleryUrls,
          status: input.status,
          updatedAt: serverTimestamp(),
        });
        const updated: Venue = {
          ...existing,
          companyName,
          companySlug,
          name,
          venueType: input.venueType,
          location,
          capacity: Math.round(input.capacity),
          basePrice: Number(input.basePrice),
          description,
          amenities,
          imageUrl,
          galleryUrls,
          status: input.status,
        };
        addFlash('success', `Changes to “${updated.name}” have been saved.`);
        return { ok: true, data: updated };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, venues, addFlash, runWithFirestoreBoundary]
  );

  const toggleVenueStatus = useCallback(
    async (venueId: string): Promise<ActionResult<Venue>> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const existing = venues.find((v) => v.id === venueId);
      if (!existing) {
        return { ok: false, error: 'Venue not found.' };
      }
      if (currentUser.role !== 'admin' && existing.ownerId !== currentUser.uid) {
        return { ok: false, error: 'You can only update status for your own venues.' };
      }
      const nextStatus: VenueStatus = existing.status === 'active' ? 'inactive' : 'active';
      const path = `venues/${venueId}`;
      try {
        await updateDoc(doc(db, 'venues', venueId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        const updated: Venue = { ...existing, status: nextStatus };
        addFlash(
          nextStatus === 'active' ? 'success' : 'info',
          `“${updated.name}” is now ${nextStatus === 'active' ? 'Active' : 'Inactive'}.`
        );
        return { ok: true, data: updated };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.UPDATE, path);
      }
    },
    [currentUser, venues, addFlash, runWithFirestoreBoundary]
  );

  const deleteVenue = useCallback(
    async (venueId: string): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      const existing = venues.find((v) => v.id === venueId);
      if (!existing) {
        return { ok: false, error: 'Venue not found.' };
      }
      if (currentUser.role !== 'admin' && existing.ownerId !== currentUser.uid) {
        return { ok: false, error: 'You can only remove venues owned by your company.' };
      }
      const hasConfirmed = confirmedSlots.some((s) => s.venueId === venueId);
      if (hasConfirmed) {
        const msg =
          'This venue still has confirmed reservations. Cancel those bookings first or set the listing to Inactive instead.';
        addFlash('warning', msg);
        return { ok: false, error: msg };
      }

      const path = `venues/${venueId}`;
      try {
        await deleteDoc(doc(db, 'venues', venueId));
        addFlash('info', `Venue “${existing.name}” has been deleted.`);
        return { ok: true };
      } catch (err) {
        return runWithFirestoreBoundary(err, OperationType.DELETE, path);
      }
    },
    [currentUser, venues, confirmedSlots, addFlash, runWithFirestoreBoundary]
  );

  const seedDemoData = useCallback(async (): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'Administrator privileges required to seed Firestore.' };
    }
    return seedDemoDataInternal(currentUser, false);
  }, [currentUser, seedDemoDataInternal]);

  return (
    <AppContext.Provider
      value={{
        users,
        companies,
        venues,
        bookings,
        confirmedSlots,
        currentUser,
        authLoading,
        venuesFromDb,
        currentPath: locationState.pathname,
        currentSearch: locationState.search,
        flashes,
        confirmDialog,
        navigate,
        addFlash,
        dismissFlash,
        clearFlashes,
        openConfirm,
        closeConfirm,
        signInWithGoogle,
        logout,
        updateProfile,
        becomeVenueCompany,
        createBooking,
        cancelOwnBooking,
        confirmBooking,
        rejectBooking,
        adminCancelBooking,
        createVenue,
        updateVenue,
        toggleVenueStatus,
        deleteVenue,
        seedDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
