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
  Guide,
  JournalPost,
  Lead,
  Review,
  Stay,
  Tour,
  Traveler,
} from "@/lib/schemas";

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
  };
  customers: {
    byId(id: string): Promise<Customer | null>;
    travelers(customerId: string): Promise<Traveler[]>;
  };
  guides: {
    list(): Promise<Guide[]>;
  };
  leads: {
    list(): Promise<Lead[]>;
    create(input: NewLeadInput): Promise<Lead>;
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
