/**
 * Ops console (Phase 7) view models.
 *
 * These types describe what `/admin` reads from the service layer. They are not
 * persistent entities — every number is computed in `src/lib/mock/build-admin.ts`
 * from the seeded database, so the dashboard can never drift from the data it
 * summarises (brief §11: KPIs computed, never typed by hand).
 */
import type {
  Booking,
  BookingStatus,
  DepartureStatus,
  Invoice,
  Localized,
  Payment,
  PaymentMethod,
  Refund,
  Tier,
  Traveler,
  Tour,
  Review,
  Destination,
  Stay,
  Extra,
  Customer,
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

export interface AdminBookingAttachment {
  id: string;
  name: string;
  sizeKb: number;
}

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
  notes: string;
  attachments: AdminBookingAttachment[];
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
  notes?: string;
  attachments?: AdminBookingAttachment[];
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
  tours: { id: string; title: Localized; durationDays: number; basePriceCents: number }[];
  guides: { id: string; name: string }[];
  today: string;
}

/** Fields the departure edit form can change; `priceCents: null` removes the override. */
export interface AdminDeparturePatch {
  startDate?: string;
  capacity?: number;
  status?: DepartureStatus;
  guideId?: string | null;
  priceCents?: number | null;
}

export interface AdminDepartureCreateInput {
  tourId: string;
  startDate: string;
  capacity: number;
  status?: DepartureStatus;
  guideId?: string | null;
  priceCents?: number | null;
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

/* ------------------------------------------------------------- tours module */

export interface AdminTourFilters {
  search?: string;
  published?: boolean;
  style?: string;
  destinationId?: string;
}

export interface AdminTourCount {
  status: "all" | "published" | "draft";
  count: number;
}

export interface AdminTourListRow extends AdminTourRow {
  slug: string;
  published: boolean;
  signature: boolean;
  style: string;
  durationDays: number;
  basePriceCents: number;
  destinationId: string;
  destinationName: Localized;
}

export interface AdminTourList {
  rows: AdminTourListRow[];
  counts: AdminTourCount[];
  filteredTotal: number;
  kpis: { total: number; published: number; draft: number; premium: number };
}

export interface AdminTourDetail {
  tour: Tour;
  destination: { id: string; name: Localized; countryCode: string } | null;
  upcomingDepartures: AdminDepartureRow[];
  recentBookings: AdminBookingRow[];
  reviews: Review[];
  performance: {
    views: number;
    conversionPercent: number;
    revenueCents: number;
    occupancyPercent: number;
    ratingAvg: number;
    ratingCount: number;
  };
}

export interface AdminTourCreateInput {
  titleEn: string;
  titleFa: string;
  summaryEn: string;
  summaryFa: string;
  destinationId: string;
  style: Tour["style"];
  groupType: Tour["groupType"];
  activityLevel: number;
  durationDays: number;
  basePriceCents: number;
  childPercent: number;
  infantPercent: number;
  singleSupplementCents: number;
  discountPercent: number;
  depositPercent: number;
  maxTravelersPerBooking: number;
  signature: boolean;
  published: boolean;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  itinerary: { titleEn: string; titleFa: string; descriptionEn: string; descriptionFa: string }[];
}

export interface AdminTourPatch {
  title?: Localized;
  summary?: Localized;
  basePriceCents?: number;
  published?: boolean;
  signature?: boolean;
  discountPercent?: number;
}

/* ----------------------------------------------------------- catalog module */

export interface AdminDestinationListRow {
  id: string;
  slug: string;
  name: Localized;
  country: Localized;
  countryCode: string;
  region: string;
  tourCount: number;
  stayCount: number;
  revenueCents: number;
  bookingsCount: number;
  lat: number;
  lng: number;
}

export interface AdminDestinationList {
  rows: AdminDestinationListRow[];
  filteredTotal: number;
  kpis: { total: number; withTours: number; withStays: number };
}

export interface AdminDestinationDetail {
  destination: Destination;
  tours: AdminTourListRow[];
  stays: Stay[];
  revenueCents: number;
  bookingsCount: number;
}

export interface AdminExtraRow {
  id: string;
  name: Localized;
  category: Extra["category"];
  priceCents: number;
  description: Localized;
}

export interface AdminExtraList {
  rows: AdminExtraRow[];
  filteredTotal: number;
}

/** Create/edit payload for a destination (catalog module). */
export interface AdminDestinationInput {
  nameEn: string;
  nameFa: string;
  countryEn: string;
  countryFa: string;
  countryCode: string;
  region: string;
  lat: number;
  lng: number;
  currency: string;
  timezone: string;
  bestMonths: number[];
  summaryEn: string;
  summaryFa: string;
  visaEn: string;
  visaFa: string;
}

export interface AdminExtraInput {
  nameEn: string;
  nameFa: string;
  category: Extra["category"];
  priceCents: number;
  descriptionEn: string;
  descriptionFa: string;
}

export interface AdminStayInput {
  nameEn: string;
  nameFa: string;
  destinationId: string;
  stars: number;
  roomTypeEn: string;
  roomTypeFa: string;
  rating: number;
  amenities: string[];
}

export interface AdminStayRow {
  id: string;
  name: Localized;
  destinationId: string;
  destinationName: Localized;
  stars: number;
  roomType: Localized;
  rating: number;
  amenities: string[];
  amenitiesCount: number;
}

export interface AdminStayList {
  rows: AdminStayRow[];
  filteredTotal: number;
}

/* ----------------------------------------------------------- customers module */

export interface AdminCustomerListRow {
  id: string;
  name: string;
  email: string;
  country: string;
  tier: Tier;
  ltvCents: number;
  bookingsCount: number;
  revenueCents: number;
  lastBookingAt: string | null;
  tags: string[];
  marketingOptIn: boolean;
  createdAt: string;
}

export interface AdminCustomerList {
  rows: AdminCustomerListRow[];
  filteredTotal: number;
  kpis: { total: number; voyager: number; elite: number; optedIn: number };
}

export interface AdminCustomerDetail {
  customer: Customer;
  travelers: Traveler[];
  bookings: AdminBookingRow[];
  reviews: Review[];
  payments: Payment[];
  totalBookings: number;
  totalRevenueCents: number;
  lastBookingAt: string | null;
}

export interface AdminCustomerSegment {
  key: string;
  label: string;
  count: number;
  revenueCents: number;
  avgLtvCents: number;
}

export interface AdminCustomerSegments {
  byTier: AdminCustomerSegment[];
  byTag: AdminCustomerSegment[];
  byCountry: AdminCustomerSegment[];
}

export interface AdminCustomerCreateInput {
  firstName: string;
  lastName: string;
  email: string;
  country: string;
  phone: string;
  tier: Tier;
  language: "en" | "fa";
  marketingOptIn: boolean;
}

export interface AdminCustomerPatch {
  firstName?: string;
  lastName?: string;
  email?: string;
  country?: string;
  phone?: string;
  tier?: Tier;
  marketingOptIn?: boolean;
}

/* ----------------------------------------------------------- finance module */

export type AdminPaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export interface AdminPaymentRow {
  id: string;
  bookingId: string;
  bookingRef: string;
  customerName: string;
  amountCents: number;
  currency: string;
  method: PaymentMethod;
  status: AdminPaymentStatus;
  createdAt: string;
}

export interface AdminPaymentList {
  rows: AdminPaymentRow[];
  filteredTotal: number;
  kpis: { total: number; succeeded: number; failed: number; refunded: number };
}

export type AdminRefundStatus = "requested" | "approved" | "rejected" | "paid";

export interface AdminRefundRow {
  id: string;
  bookingId: string;
  bookingRef: string;
  customerName: string;
  amountCents: number;
  reason: string;
  status: AdminRefundStatus;
  createdAt: string;
}

export interface AdminRefundList {
  rows: AdminRefundRow[];
  filteredTotal: number;
  kpis: { total: number; requested: number; approved: number; paid: number };
}

export type AdminInvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "void";

export interface AdminInvoiceRow {
  id: string;
  number: string;
  customerId: string;
  customerName: string;
  bookingId: string | null;
  amountCents: number;
  status: AdminInvoiceStatus;
  dueDate: string;
  issuedAt: string;
}

export interface AdminInvoiceList {
  rows: AdminInvoiceRow[];
  filteredTotal: number;
  kpis: { total: number; paid: number; overdue: number; draft: number };
}

export interface AdminInvoiceDetail {
  invoice: Invoice;
  customer: Customer | null;
  booking: Booking | null;
}

export interface AdminInvoiceCreateInput {
  customerId: string;
  bookingId: string | null;
  amountCents: number;
  dueDate: string;
  status: AdminInvoiceStatus;
}

/* ------------------------------------------------------ ops console: rest */

export interface AdminLeadRow {
  id: string;
  name: string;
  email: string;
  destination: string;
  travelers: number;
  budgetCents: number;
  valueCents: number;
  stage: "new" | "contacted" | "proposal-sent" | "negotiation" | "won" | "lost";
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
}
export interface AdminLeadList {
  rows: AdminLeadRow[];
  filteredTotal: number;
  stages: { stage: AdminLeadRow["stage"]; count: number; valueCents: number }[];
  kpis: { total: number; open: number; won: number; pipelineCents: number };
}
export interface AdminLeadDetail {
  lead: AdminLeadRow;
  proposedDays: { day: number; title: string; detail: string }[];
  proposedTotalCents: number;
}

export type AdminReviewStatus = "pending" | "published" | "hidden";
export type AdminReviewSentiment = "positive" | "neutral" | "negative";
export interface AdminReviewRow {
  id: string;
  tourId: string;
  tourTitle: string;
  customerName: string;
  rating: number;
  title: string;
  body: string;
  status: AdminReviewStatus;
  sentiment: AdminReviewSentiment;
  operatorReply: string | null;
  featured: boolean;
  createdAt: string;
}
/** Persisted moderation edits for one review (overlay key `karvan:admin-reviews`). */
export interface AdminReviewPatch {
  id: string;
  status?: AdminReviewStatus;
  operatorReply?: string | null;
  featured?: boolean;
}
export interface AdminReviewList {
  rows: AdminReviewRow[];
  filteredTotal: number;
  kpis: { total: number; pending: number; published: number; average: number };
}

export interface AdminSupportRow {
  id: string;
  ref: string;
  subject: string;
  customerName: string;
  status: "open" | "pending" | "resolved";
  priority: "low" | "normal" | "high" | "urgent";
  assigneeName: string | null;
  messagesCount: number;
  updatedAt: string;
}
export interface AdminSupportList {
  rows: AdminSupportRow[];
  filteredTotal: number;
  kpis: { total: number; open: number; pending: number; urgent: number };
}
export interface AdminSupportDetail {
  thread: {
    id: string;
    ref: string;
    subject: string;
    customerId: string;
    customerName: string;
    bookingId: string | null;
    status: "open" | "pending" | "resolved";
    priority: "low" | "normal" | "high" | "urgent";
    assigneeId: string | null;
    messages: { id: string; author: "customer" | "agent"; body: string; createdAt: string }[];
    createdAt: string;
  };
}

export interface AdminSupplierRow {
  id: string;
  name: string;
  type: "hotel" | "transport" | "activity" | "restaurant";
  destinationName: string;
  rating: number;
  paymentTerms: string;
  contractEnds: string;
  active: boolean;
}
export interface AdminSupplierList {
  rows: AdminSupplierRow[];
  filteredTotal: number;
  kpis: { total: number; active: number; hotel: number; expiring: number };
}
export interface AdminSupplierDetail {
  supplier: AdminSupplierRow & { contactEmail: string; destinationId: string };
  payoutsCents: number;
}

export interface AdminGuideRow {
  id: string;
  name: string;
  languages: string[];
  destinationName: string;
  rating: number;
  tripsLed: number;
  active: boolean;
  upcomingTrips: { departureId: string; tourTitle: string; startDate: string }[];
}
export interface AdminGuideList {
  rows: AdminGuideRow[];
  filteredTotal: number;
  kpis: { total: number; active: number; avgRating: number };
}

export interface AdminAgentRow {
  id: string;
  name: string;
  company: string;
  commissionPercent: number;
  bookingsCount: number;
  payoutPendingCents: number;
  active: boolean;
}
export interface AdminAgentList {
  rows: AdminAgentRow[];
  filteredTotal: number;
  kpis: { total: number; active: number; payoutPendingCents: number };
}

export interface AdminPromotionRow {
  id: string;
  code: string;
  kind: "percent" | "fixed" | "free-extra";
  value: number;
  minSpendCents: number;
  redemptions: number;
  maxRedemptions: number | null;
  featured: boolean;
  active: boolean;
  endsAt: string;
  description: string;
}
export interface AdminPromotionList {
  rows: AdminPromotionRow[];
  filteredTotal: number;
  kpis: { total: number; active: number; featured: number };
}
export interface AdminPromotionCreateInput {
  code: string;
  kind: "percent" | "fixed" | "free-extra";
  value: number;
  minSpendCents: number;
  maxRedemptions: number | null;
  description: string;
}

export interface AdminGiftCardRow {
  id: string;
  code: string;
  recipientName: string;
  initialCents: number;
  balanceCents: number;
  design: string;
  status: "active" | "redeemed" | "expired";
  createdAt: string;
}
export interface AdminGiftCardList {
  rows: AdminGiftCardRow[];
  filteredTotal: number;
  kpis: { total: number; active: number; outstandingCents: number };
}
export interface AdminGiftCardCreateInput {
  recipientName: string;
  initialCents: number;
  design: string;
}
export interface AdminGiftCardPatch {
  status?: AdminGiftCardRow["status"];
}

export interface AdminReferralRow {
  id: string;
  referrerName: string;
  code: string;
  friendsInvited: number;
  friendsBooked: number;
  rewardPoints: number;
}
export interface AdminReferralList {
  rows: AdminReferralRow[];
  filteredTotal: number;
  kpis: { total: number; booked: number; points: number };
}

export interface AdminBannerRow {
  id: string;
  placement: "announcement" | "home-hero" | "deal-tile";
  title: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
}
export interface AdminBannerList {
  rows: AdminBannerRow[];
  filteredTotal: number;
}
export interface AdminBannerCreateInput {
  placement: AdminBannerRow["placement"];
  title: string;
  endsAt: string;
}
export interface AdminBannerPatch {
  active?: boolean;
}

export interface AdminPayoutRow {
  id: string;
  supplierName: string;
  period: string;
  amountCents: number;
  status: "scheduled" | "sent" | "paid";
  dueDate: string;
}
export interface AdminPayoutList {
  rows: AdminPayoutRow[];
  filteredTotal: number;
  kpis: { total: number; scheduled: number; paidCents: number };
}
export interface AdminPayoutPatch {
  status?: AdminPayoutRow["status"];
}

export interface AdminFinanceReport {
  byTour: { tourId: string; title: string; revenueCents: number; costCents: number; marginCents: number }[];
  byMonth: { month: string; revenueCents: number; costCents: number }[];
  totals: { revenueCents: number; costCents: number; marginCents: number };
}

export interface AdminJournalRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  authorName: string;
  readMinutes: number;
  featured: boolean;
  publishedAt: string;
}
export interface AdminJournalList {
  rows: AdminJournalRow[];
  filteredTotal: number;
  kpis: { total: number; featured: number; categories: number };
}
export interface AdminJournalDetail {
  post: {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    authorId: string;
    readMinutes: number;
    featured: boolean;
    publishedAt: string;
  };
}

export interface AdminPageRow {
  id: string;
  title: string;
  slug: string;
  updatedAt: string;
}
export interface AdminFaqRow {
  id: string;
  category: string;
  question: string;
  answer: string;
  order: number;
}
export interface AdminMediaRow {
  id: string;
  key: string;
  kind: "image";
  usedBy: string;
}
export interface AdminContentList {
  rows: AdminPageRow[];
  filteredTotal: number;
}

export interface AdminReportsHub {
  kpis: { revenueCents: number; bookings: number; travelers: number; conversionPercent: number };
  byChannel: { channel: string; bookings: number; revenueCents: number }[];
  byMonth: { month: string; bookings: number; revenueCents: number }[];
  topTours: AdminTourRow[];
}

export interface AdminSettingsField {
  label: string;
  value: string;
}

export interface AdminSettingsSection {
  key: string;
  title: string;
  description: string;
  fields: AdminSettingsField[];
}
