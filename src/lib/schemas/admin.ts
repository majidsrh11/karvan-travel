/**
 * Ops console (Phase 7) view models.
 *
 * These types describe what `/admin` reads from the service layer. They are not
 * persistent entities — every number is computed in `src/lib/mock/build-admin.ts`
 * from the seeded database, so the dashboard can never drift from the data it
 * summarises (brief §11: KPIs computed, never typed by hand).
 */
import type {
  BookingStatus,
  DepartureStatus,
  Invoice,
  Localized,
  Payment,
  PaymentMethod,
  Refund,
  Tier,
  Traveler,
} from "./index";

export type AdminRange = "7d" | "30d" | "90d";
export type AdminCompare = boolean;

export type AdminSearchType = "booking" | "customer" | "tour" | "invoice";
export type AdminSearchScope = AdminSearchType | "all";

export interface AdminSearchResult {
  type: AdminSearchType;
  id: string;
  label: string;
  sublabel: string;
  /** Where the result opens once its module ships (see the shell's ready list). */
  href: string;
}

export type AdminKpiFormat = "currency" | "number" | "percent";

export interface AdminKpi {
  key: "gross" | "net" | "bookings" | "travelers" | "aov" | "conversion";
  value: number;
  /** Percent change against the previous period of the same length. */
  deltaPercent: number;
  format: AdminKpiFormat;
  /** One value per day of the current period, for the sparkline. */
  series: number[];
}

export interface AdminSeriesPoint {
  date: string;
  revenueCents: number;
  bookings: number;
  previousRevenueCents: number;
  previousBookings: number;
}

export interface AdminUpcomingDeparture {
  id: string;
  tourId: string;
  tourTitle: Localized;
  image: string | null;
  startDate: string;
  guideName: string | null;
  sold: number;
  capacity: number;
  /** Paid amount over total amount for the bookings on this departure. */
  paidPercent: number;
  status: DepartureStatus;
}

export interface AdminPipelineSlice {
  status: BookingStatus;
  count: number;
}

export interface AdminFunnelStep {
  key: "sessions" | "views" | "checkout" | "payment" | "confirmed";
  value: number;
  /** Share of the previous step, 0–100. Null for the first step. */
  stepPercent: number | null;
}

export interface AdminDestinationRow {
  id: string;
  name: Localized;
  countryCode: string;
  lat: number;
  lng: number;
  revenueCents: number;
  bookings: number;
  growthPercent: number;
}

export interface AdminTourRow {
  id: string;
  title: Localized;
  bookings: number;
  revenueCents: number;
  rating: number;
  occupancyPercent: number;
}

export interface AdminHeatmapWeek {
  weekStart: string;
  sold: number;
  capacity: number;
  /** Sold over capacity, 0–100. */
  percent: number;
}

export interface AdminHeatmapRow {
  tourId: string;
  title: Localized;
  weeks: AdminHeatmapWeek[];
}

export interface AdminActionItem {
  key: "refunds" | "unpaid" | "reviews" | "leads" | "passports";
  count: number;
  /** Money involved, when the item has one. */
  amountCents: number | null;
  href: string;
}

export interface AdminChannelRow {
  channel: "direct" | "organic" | "paid" | "agent" | "referral";
  bookings: number;
  revenueCents: number;
  sharePercent: number;
}

export interface AdminActivityRow {
  id: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
}

export interface AdminTeamMember {
  id: string;
  name: string;
  role: string;
  lastActiveAt: string;
}

/* ----------------------------------------------------------- bookings module */

export type AdminBookingChannel = "direct" | "organic" | "paid" | "agent" | "referral";
export type AdminBookingPaymentState = "paid" | "partial" | "unpaid";

/** One row in the bookings list, joined with its customer and tour. */
export interface AdminBookingRow {
  id: string;
  ref: string;
  status: BookingStatus;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerTier: Tier;
  tourId: string;
  tourTitle: Localized;
  tourSlug: string;
  departureId: string | null;
  departureStart: string | null;
  departureStatus: DepartureStatus | null;
  adults: number;
  children: number;
  infants: number;
  pax: number;
  totalCents: number;
  paidCents: number;
  balanceCents: number;
  channel: AdminBookingChannel;
  couponCode: string | null;
  paymentMethod: PaymentMethod | null;
  createdAt: string;
  updatedAt: string;
}

/** Filters are plain JSON so a saved view can live in localStorage. */
export interface AdminBookingFilters {
  search?: string;
  status?: BookingStatus[];
  channel?: AdminBookingChannel[];
  payment?: AdminBookingPaymentState;
  tourId?: string;
  /** Departure start date range, YYYY-MM-DD. */
  from?: string;
  to?: string;
}

export interface AdminBookingCount {
  status: BookingStatus | "all";
  count: number;
}

export interface AdminBookingList {
  rows: AdminBookingRow[];
  counts: AdminBookingCount[];
  /** Sum of the filtered rows. */
  totalCents: number;
  /** Rows matching the filters. */
  filteredTotal: number;
}

export interface AdminBookingOptionDeparture {
  id: string;
  startDate: string;
  capacity: number;
  sold: number;
  priceCents: number | null;
  status: DepartureStatus;
}

export interface AdminBookingOptionTour {
  id: string;
  slug: string;
  title: Localized;
  durationDays: number;
  basePriceCents: number;
  childPercent: number;
  infantPercent: number;
  departures: AdminBookingOptionDeparture[];
}

export interface AdminBookingOptionCustomer {
  id: string;
  name: string;
  email: string;
  tier: Tier;
}

export interface AdminBookingOptions {
  tours: AdminBookingOptionTour[];
  customers: AdminBookingOptionCustomer[];
  today: string;
}

export interface AdminBookingCalendarDeparture {
  id: string;
  tourId: string;
  tourTitle: Localized;
  startDate: string;
  durationDays: number;
  capacity: number;
  sold: number;
  status: DepartureStatus;
  guideName: string | null;
  bookingCount: number;
  revenueCents: number;
}

export interface AdminBookingCalendar {
  departures: AdminBookingCalendarDeparture[];
  /** Bookings with no departure attached (they cannot sit on the calendar). */
  unscheduled: AdminBookingRow[];
  today: string;
}

export type AdminBookingTimelineKind =
  | "created"
  | "updated"
  | "payment"
  | "refund"
  | "invoice";

export interface AdminBookingTimelineEntry {
  id: string;
  kind: AdminBookingTimelineKind;
  at: string;
  amountCents: number | null;
  /** Invoice number or payment method, when the row has one. */
  detail: string | null;
}

export interface AdminBookingDetail {
  row: AdminBookingRow;
  tour: { id: string; slug: string; title: Localized; durationDays: number };
  departure: AdminBookingCalendarDeparture | null;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
    country: string;
    tier: Tier;
    ltvCents: number;
    since: string;
  };
  travelers: Traveler[];
  payments: Payment[];
  refunds: Refund[];
  invoices: Invoice[];
  extras: { id: string; name: Localized; priceCents: number }[];
  timeline: AdminBookingTimelineEntry[];
}

/** What the create wizard posts; the adapter builds the booking from it. */
export interface AdminBookingCreateInput {
  tourId: string;
  departureId: string | null;
  customerId: string;
  adults: number;
  children: number;
  infants: number;
  totalCents: number;
  paidCents: number;
  status: BookingStatus;
  channel: AdminBookingChannel;
  paymentMethod?: PaymentMethod;
  couponCode?: string | null;
}

/** The edit form only touches these fields. */
export interface AdminBookingPatch {
  status?: BookingStatus;
  departureId?: string | null;
  adults?: number;
  children?: number;
  infants?: number;
  totalCents?: number;
}

/* --------------------------------------------------------- departures module */

export type AdminDepartureCapacityState = "open" | "few" | "full";

/** One row in the departures list, joined with its tour and destination. */
export interface AdminDepartureRow {
  id: string;
  tourId: string;
  tourSlug: string;
  tourTitle: Localized;
  destinationId: string;
  destinationName: Localized;
  startDate: string;
  /** Last day of the trip, inclusive. */
  endDate: string;
  durationDays: number;
  capacity: number;
  sold: number;
  held: number;
  waitlist: number;
  /** capacity - sold - held, never below zero. */
  remaining: number;
  /** Sold over capacity, 0–100. */
  fillPercent: number;
  status: DepartureStatus;
  guideId: string | null;
  guideName: string | null;
  /** Non-cancelled bookings on this departure. */
  bookingCount: number;
  paxCount: number;
  revenueCents: number;
  /** Effective adult price: the departure override, or the tour base price. */
  priceCents: number;
  priceIsOverride: boolean;
}

/** Filters are plain JSON; the list keeps them in component state. */
export interface AdminDepartureFilters {
  search?: string;
  status?: DepartureStatus[];
  tourId?: string;
  capacity?: AdminDepartureCapacityState;
  /** Start date range, YYYY-MM-DD. */
  from?: string;
  to?: string;
}

export interface AdminDepartureCount {
  status: DepartureStatus | "all";
  count: number;
}

export interface AdminDepartureList {
  rows: AdminDepartureRow[];
  counts: AdminDepartureCount[];
  filteredTotal: number;
  capacityTotal: number;
  soldTotal: number;
  /** Booked value on the filtered departures. */
  revenueCents: number;
}

export interface AdminDepartureCalendar {
  departures: AdminDepartureRow[];
  today: string;
}

export interface AdminDepartureOptions {
  tours: { id: string; title: Localized }[];
  today: string;
}

export type AdminDeparturePassengerKind = "adult" | "child" | "infant";

export interface AdminDeparturePassenger {
  id: string;
  name: string;
  kind: AdminDeparturePassengerKind;
  bookingId: string;
  bookingRef: string;
  customerName: string;
  status: BookingStatus;
  nationality: string | null;
  passportLast4: string | null;
  passportExpiry: string | null;
  dietary: string | null;
  /** True when the party slot has no traveler record yet. */
  missing: boolean;
}

export interface AdminDepartureDetail {
  row: AdminDepartureRow;
  tour: { id: string; slug: string; title: Localized; durationDays: number };
  destination: { id: string; name: Localized; countryCode: string } | null;
  guide: { id: string; name: string; languages: string[]; rating: number } | null;
  passengers: AdminDeparturePassenger[];
  bookings: {
    id: string;
    ref: string;
    customerName: string;
    pax: number;
    status: BookingStatus;
    totalCents: number;
  }[];
  party: { adults: number; children: number; infants: number };
}

export interface AdminDashboard {
  range: AdminRange;
  periodStart: string;
  periodEnd: string;
  updatedAt: string;
  kpis: AdminKpi[];
  series: AdminSeriesPoint[];
  departures: AdminUpcomingDeparture[];
  /** True when nothing departs within seven days and the next ones are shown. */
  departuresFallback: boolean;
  pipeline: AdminPipelineSlice[];
  funnel: AdminFunnelStep[];
  destinations: AdminDestinationRow[];
  tours: AdminTourRow[];
  heatmap: AdminHeatmapRow[];
  heatmapWeeks: string[];
  actions: AdminActionItem[];
  channels: AdminChannelRow[];
  activity: AdminActivityRow[];
  team: AdminTeamMember[];
}
