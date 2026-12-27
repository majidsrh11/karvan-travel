/**
 * The service layer contract (brief §0.1). Every screen reads and writes through
 * an adapter implementing this interface; swapping mock → HTTP means replacing
 * the adapter in `src/lib/api/client.ts`, never rewriting a component.
 */
import type {
  Booking,
  Customer,
  Destination,
  Departure,
  Extra,
  GiftCard,
  Guide,
  Invoice,
  JournalPost,
  Lead,
  Notification,
  Refund,
  Review,
  Stay,
  Tour,
  Traveler,
} from "@/lib/schemas";
import type {
  AdminBookingCalendar,
  AdminBookingCreateInput,
  AdminBookingDetail,
  AdminBookingFilters,
  AdminBookingList,
  AdminBookingOptions,
  AdminBookingPatch,
  AdminBookingRow,
  AdminDashboard,
  AdminDepartureCalendar,
  AdminDepartureDetail,
  AdminDepartureFilters,
  AdminDepartureList,
  AdminDepartureOptions,
  AdminRange,
  AdminSearchResult,
  AdminSearchScope,
} from "@/lib/schemas/admin";
import type {
  AccountDocument,
  AccountPreferences,
  AccountProfile,
  AccountSecurity,
  AccountTransaction,
  MessageAttachment,
  MessageThread,
  NewDocumentInput,
  NewReviewInput,
  NewSavedCardInput,
  NotificationPreference,
  Referral,
  RewardEntry,
  SavedCard,
  WishlistCollection,
  WishlistItem,
} from "@/lib/schemas/account";

export interface TourFilter {
  destinationId?: string;
  style?: Tour["style"];
  groupType?: Tour["groupType"];
  signature?: boolean;
  minPriceCents?: number;
  maxPriceCents?: number;
  minDays?: number;
  maxDays?: number;
  minRating?: number;
  search?: string;
  sort?: "recommended" | "price-asc" | "price-desc" | "rating" | "duration" | "soonest";
  page?: number;
  pageSize?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface KarvanApi {
  tours: {
    list(filter?: TourFilter): Promise<Paginated<Tour>>;
    bySlug(slug: string): Promise<Tour | null>;
    byId(id: string): Promise<Tour | null>;
    departures(tourId: string): Promise<Departure[]>;
    similar(tourId: string, limit?: number): Promise<Tour[]>;
  };
  destinations: {
    list(): Promise<Destination[]>;
    bySlug(slug: string): Promise<Destination | null>;
    tours(destinationId: string): Promise<Tour[]>;
  };
  stays: {
    list(destinationId?: string): Promise<Stay[]>;
  };
  extras: {
    list(): Promise<Extra[]>;
  };
  reviews: {
    forTour(tourId: string, limit?: number): Promise<Review[]>;
    mine(customerId: string): Promise<Review[]>;
    create(customerId: string, input: NewReviewInput): Promise<Review>;
    update(
      id: string,
      patch: {
        rating: number;
        categories: Review["categories"];
        title: string;
        body: string;
      },
    ): Promise<Review>;
    remove(id: string): Promise<void>;
  };
  journal: {
    list(limit?: number): Promise<JournalPost[]>;
    bySlug(slug: string): Promise<JournalPost | null>;
  };
  bookings: {
    list(customerId?: string): Promise<Booking[]>;
    byRef(ref: string): Promise<Booking | null>;
    create(input: NewBookingInput): Promise<Booking>;
    payBalance(bookingId: string, amountCents: number): Promise<Booking>;
    cancel(bookingId: string, input?: { reason?: string }): Promise<Booking>;
    changeDeparture(bookingId: string, departureId: string): Promise<Booking>;
  };
  customers: {
    byId(id: string): Promise<Customer | null>;
    travelers(customerId: string): Promise<Traveler[]>;
  };
  /* ------------------------------------------------------- traveler area */
  wishlist: {
    collections(customerId: string): Promise<WishlistCollection[]>;
    items(customerId: string): Promise<WishlistItem[]>;
    createCollection(
      customerId: string,
      input: { name: string; description?: string },
    ): Promise<WishlistCollection>;
    updateCollection(
      id: string,
      patch: { name?: string; description?: string; shared?: boolean },
    ): Promise<WishlistCollection>;
    deleteCollection(id: string): Promise<void>;
    addItem(
      customerId: string,
      input: { collectionId: string; tourId: string; note?: string; priceDropAlert?: boolean },
    ): Promise<WishlistItem>;
    updateItem(
      id: string,
      patch: { note?: string; priceDropAlert?: boolean; collectionId?: string },
    ): Promise<WishlistItem>;
    removeItem(id: string): Promise<void>;
  };
  accountPayments: {
    cards(customerId: string): Promise<SavedCard[]>;
    addCard(customerId: string, input: NewSavedCardInput): Promise<SavedCard>;
    removeCard(id: string): Promise<void>;
    setDefaultCard(customerId: string, id: string): Promise<SavedCard[]>;
    transactions(customerId: string): Promise<AccountTransaction[]>;
    invoices(customerId: string): Promise<Invoice[]>;
    refunds(customerId: string): Promise<Refund[]>;
    giftCards(customerId: string): Promise<GiftCard[]>;
  };
  rewards: {
    entries(customerId: string): Promise<RewardEntry[]>;
    referral(customerId: string): Promise<Referral>;
    redeem(customerId: string, points: number, rewardId: string): Promise<RewardEntry>;
  };
  accountTravelers: {
    list(customerId: string): Promise<Traveler[]>;
    save(customerId: string, input: Traveler): Promise<Traveler>;
    remove(id: string): Promise<void>;
  };
  documents: {
    list(customerId: string): Promise<AccountDocument[]>;
    add(customerId: string, input: NewDocumentInput): Promise<AccountDocument>;
    remove(id: string): Promise<void>;
  };
  messages: {
    threads(customerId: string): Promise<MessageThread[]>;
    send(
      threadId: string,
      body: string,
      attachments?: MessageAttachment[],
    ): Promise<MessageThread>;
    markRead(threadId: string): Promise<MessageThread>;
    rate(threadId: string, rating: number): Promise<MessageThread>;
  };
  notifications: {
    list(customerId: string): Promise<Notification[]>;
    markRead(id: string): Promise<Notification>;
    markAllRead(customerId: string): Promise<Notification[]>;
    prefs(customerId: string): Promise<NotificationPreference>;
    savePrefs(
      customerId: string,
      prefs: NotificationPreference,
    ): Promise<NotificationPreference>;
  };
  settings: {
    profile(customerId: string): Promise<AccountProfile>;
    saveProfile(customerId: string, patch: Partial<AccountProfile>): Promise<AccountProfile>;
    preferences(customerId: string): Promise<AccountPreferences>;
    savePreferences(
      customerId: string,
      patch: Partial<AccountPreferences>,
    ): Promise<AccountPreferences>;
    security(customerId: string): Promise<AccountSecurity>;
    saveSecurity(customerId: string, patch: Partial<AccountSecurity>): Promise<AccountSecurity>;
    deleteAccount(customerId: string): Promise<void>;
  };
  guides: {
    list(): Promise<Guide[]>;
  };
  leads: {
    list(): Promise<Lead[]>;
    create(input: NewLeadInput): Promise<Lead>;
  };
  /* ------------------------------------------------------------ ops console */
  admin: {
    dashboard(range?: AdminRange): Promise<AdminDashboard>;
    search(
      query: string,
      scope?: AdminSearchScope,
      limit?: number,
    ): Promise<AdminSearchResult[]>;
    bookings: {
      list(filters?: AdminBookingFilters): Promise<AdminBookingList>;
      byRef(ref: string): Promise<AdminBookingDetail | null>;
      options(): Promise<AdminBookingOptions>;
      calendar(): Promise<AdminBookingCalendar>;
      create(input: AdminBookingCreateInput): Promise<AdminBookingRow>;
      update(ref: string, patch: AdminBookingPatch): Promise<AdminBookingRow>;
    };
    departures: {
      list(filters?: AdminDepartureFilters): Promise<AdminDepartureList>;
      byId(id: string): Promise<AdminDepartureDetail | null>;
      calendar(): Promise<AdminDepartureCalendar>;
      options(): Promise<AdminDepartureOptions>;
    };
  };
  /** Demo-only: wipes localStorage mutations and returns to the seed. */
  resetDemoData(): Promise<void>;
}

export interface NewBookingInput {
  tourId: string;
  departureId: string | null;
  customerId: string;
  adults: number;
  children: number;
  infants: number;
  totalCents: number;
  couponCode?: string | null;
  /**
   * Phase 5: a checkout that takes a deposit is `deposit-paid` from the first
   * second, a full payment is `fully-paid`. Defaults to `pending` so older
   * callers keep their behaviour.
   */
  status?: Booking["status"];
  /** Only the amount actually charged now (deposit or full). */
  paidCents?: number;
  paymentMethod?: Booking["paymentMethod"];
  extraIds?: string[];
}

export interface NewLeadInput {
  name: string;
  email: string;
  destination: string;
  travelers: number;
  budgetCents: number;
  message?: string;
}
