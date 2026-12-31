/**
 * Persisted demo overlay.
 *
 * The mock adapter keeps its mutations in memory, which is enough for one tab
 * but not for the brief's requirement that a booking made in `/checkout` shows
 * up in `/account/trips` *and* `/admin/bookings` after a navigation — Next
 * remounts the tree and a full reload drops a module-local Map.
 *
 * So the overlay is mirrored into `localStorage` in the browser and left
 * untouched on the server (where it must stay deterministic for prerender,
 * L-021/L-022). Reads always merge seed + overlay, so the demo still starts
 * from the same seed every time.
 *
 * Phase 6 extends the same mechanism to every traveler-area mutation: wishlist,
 * saved cards, notification reads and preferences, message threads, saved
 * travelers, documents, reviews and settings (L-040).
 */
import type { Booking, Departure, GiftCard, Invoice, Lead, Notification, Refund, Review, Tour, Traveler } from "@/lib/schemas";
import type {
  AccountDocument,
  AccountPreferences,
  AccountProfile,
  AccountSecurity,
  MessageThread,
  NotificationPreference,
  RewardEntry,
  SavedCard,
  WishlistCollection,
  WishlistItem,
} from "@/lib/schemas/account";

export const BOOKINGS_KEY = "karvan:bookings-overlay";
export const LEADS_KEY = "karvan:leads-overlay";
export const TOURS_KEY = "karvan:tours-overlay";
export const ARCHIVED_TOURS_KEY = "karvan:archived-tours";
export const DESTINATIONS_KEY = "karvan:admin-destinations";
export const EXTRAS_KEY = "karvan:admin-extras";
export const STAYS_KEY = "karvan:admin-stays";
export const CUSTOMERS_KEY = "karvan:admin-customers";
export const ADMIN_SETTINGS_KEY = "karvan:admin-settings";
export const DEPARTURES_KEY = "karvan:admin-departures";
export const INVOICES_KEY = "karvan:admin-invoices";
export const GIFTCARDS_KEY = "karvan:admin-giftcards";
export const PAYOUTS_KEY = "karvan:admin-payouts";
export const BANNERS_KEY = "karvan:admin-banners";
export const REFERRALS_KEY = "karvan:admin-referrals";
export const REVIEWS_KEY = "karvan:admin-reviews";

/** One key per mutable account collection. */
export const ACCOUNT_KEYS = {
  wishlistCollections: "karvan:account-wishlist-collections",
  wishlistItems: "karvan:account-wishlist-items",
  cards: "karvan:account-cards",
  notifications: "karvan:account-notifications",
  notificationPrefs: "karvan:account-notification-prefs",
  threads: "karvan:account-threads",
  travelers: "karvan:account-travelers",
  documents: "karvan:account-documents",
  reviews: "karvan:account-reviews",
  rewardEntries: "karvan:account-rewards",
  refunds: "karvan:account-refunds",
  deleted: "karvan:account-deleted",
  profile: "karvan:account-profile",
  preferences: "karvan:account-preferences",
  security: "karvan:account-security",
  profileDeleted: "karvan:account-deleted",
} as const;

/**
 * Server-side memory store. The client `api` now calls the mock adapter through
 * `/api/data` on the server, so demo mutations (bookings, wishlist, admin
 * edits) must survive between requests for the lifetime of the server process.
 * During prerender nothing writes, so pages stay deterministic.
 */
const memoryStore = new Map<string, string>();
const memoryStorage: Storage = {
  get length() {
    return memoryStore.size;
  },
  clear: () => memoryStore.clear(),
  getItem: (key) => memoryStore.get(key) ?? null,
  key: (index) => Array.from(memoryStore.keys())[index] ?? null,
  removeItem: (key) => {
    memoryStore.delete(key);
  },
  setItem: (key, value) => {
    memoryStore.set(key, String(value));
  },
};

function storage(): Storage | null {
  if (typeof window === "undefined") return memoryStorage;
  try {
    return window.localStorage;
  } catch {
    // Private mode / blocked storage: the demo still works, just not persisted.
    return null;
  }
}

function readArray<T>(key: string): T[] {
  const store = storage();
  if (!store) return [];
  const raw = store.getItem(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    // A corrupt entry must not take the demo down.
    store.removeItem(key);
    return [];
  }
}

function writeArray<T>(key: string, value: T[]): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // Quota errors are not worth breaking a checkout for.
  }
}

export function readObject<T>(key: string): T | null {
  const store = storage();
  if (!store) return null;
  const raw = store.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    store.removeItem(key);
    return null;
  }
}

export function writeObject<T>(key: string, value: T): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function readOverlay<T>(key: string): T[] {
  return readArray<T>(key);
}

/** Deleted seed ids per collection, so a seed row can be removed as well as edited. */
function readDeletedMap(): Record<string, string[]> {
  return readObject<Record<string, string[]>>(ACCOUNT_KEYS.deleted) ?? {};
}

export function readDeletedIds(collection: string): string[] {
  return readDeletedMap()[collection] ?? [];
}

export function addDeletedId(collection: string, id: string): void {
  const map = readDeletedMap();
  const list = map[collection] ?? [];
  if (!list.includes(id)) map[collection] = [...list, id];
  writeObject(ACCOUNT_KEYS.deleted, map);
}

export function writeOverlay<T>(key: string, value: T[]): void {
  writeArray(key, value);
}

export function upsertOverlay<T extends { id: string }>(key: string, item: T): void {
  const current = readArray<T>(key);
  const index = current.findIndex((entry) => entry.id === item.id);
  if (index >= 0) current[index] = item;
  else current.push(item);
  writeArray(key, current);
}

export function removeFromOverlay(key: string, id: string): void {
  writeArray(
    key,
    readArray<{ id: string }>(key).filter((entry) => entry.id !== id),
  );
}

/* ------------------------------------------------------------- bookings/leads */

export function readBookingsOverlay(): Booking[] {
  return readArray<Booking>(BOOKINGS_KEY);
}

export function upsertBookingOverlay(booking: Booking): void {
  upsertOverlay(BOOKINGS_KEY, booking);
}

export function readLeadsOverlay(): Lead[] {
  return readArray<Lead>(LEADS_KEY);
}

export function addLeadOverlay(lead: Lead): void {
  writeArray(LEADS_KEY, [lead, ...readLeadsOverlay()]);
}

export const readDeparturesOverlay = () => readOverlay<Departure>(DEPARTURES_KEY);
export const readInvoicesOverlay = () => readOverlay<Invoice>(INVOICES_KEY);
export const readGiftCardsOverlay = () => readOverlay<GiftCard>(GIFTCARDS_KEY);

export function readToursOverlay(): Tour[] {
  return readArray<Tour>(TOURS_KEY);
}

export function upsertTourOverlay(tour: Tour): void {
  upsertOverlay(TOURS_KEY, tour);
}

export function readArchivedTourIds(): string[] {
  return readArray<string>(ARCHIVED_TOURS_KEY);
}

export function addArchivedTourId(id: string): void {
  const current = readArchivedTourIds();
  if (!current.includes(id)) writeArray(ARCHIVED_TOURS_KEY, [...current, id]);
}

/* ------------------------------------------------------ typed account readers */

export const readWishlistCollections = () => readOverlay<WishlistCollection>(ACCOUNT_KEYS.wishlistCollections);
export const readWishlistItems = () => readOverlay<WishlistItem>(ACCOUNT_KEYS.wishlistItems);
export const readSavedCards = () => readOverlay<SavedCard>(ACCOUNT_KEYS.cards);
export const readNotificationOverlay = () => readOverlay<Notification>(ACCOUNT_KEYS.notifications);
export const readThreadOverlay = () => readOverlay<MessageThread>(ACCOUNT_KEYS.threads);
export const readTravelerOverlay = () => readOverlay<Traveler>(ACCOUNT_KEYS.travelers);
export const readDocumentOverlay = () => readOverlay<AccountDocument>(ACCOUNT_KEYS.documents);
export const readReviewOverlay = () => readOverlay<Review>(ACCOUNT_KEYS.reviews);
export const readRewardOverlay = () => readOverlay<RewardEntry>(ACCOUNT_KEYS.rewardEntries);
export const readRefundOverlay = () => readOverlay<Refund>(ACCOUNT_KEYS.refunds);

export const readNotificationPrefs = () =>
  readObject<NotificationPreference>(ACCOUNT_KEYS.notificationPrefs);
export const readProfileOverlay = () => readObject<AccountProfile>(ACCOUNT_KEYS.profile);
export const readPreferencesOverlay = () =>
  readObject<AccountPreferences>(ACCOUNT_KEYS.preferences);
export const readSecurityOverlay = () => readObject<AccountSecurity>(ACCOUNT_KEYS.security);

export function clearOverlays(): void {
  const store = storage();
  if (!store) return;
  store.removeItem(BOOKINGS_KEY);
  store.removeItem(LEADS_KEY);
  store.removeItem(TOURS_KEY);
  store.removeItem(ARCHIVED_TOURS_KEY);
  store.removeItem(DESTINATIONS_KEY);
  store.removeItem(EXTRAS_KEY);
  store.removeItem(STAYS_KEY);
  store.removeItem(CUSTOMERS_KEY);
  store.removeItem(ADMIN_SETTINGS_KEY);
  store.removeItem(DEPARTURES_KEY);
  store.removeItem(INVOICES_KEY);
  store.removeItem(GIFTCARDS_KEY);
  store.removeItem(PAYOUTS_KEY);
  store.removeItem(BANNERS_KEY);
  store.removeItem(REFERRALS_KEY);
  store.removeItem(REVIEWS_KEY);
  for (const key of Object.values(ACCOUNT_KEYS)) store.removeItem(key);
}
