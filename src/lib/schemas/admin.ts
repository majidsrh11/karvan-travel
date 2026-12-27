/**
 * Ops console (Phase 7) view models.
 *
 * These types describe what `/admin` reads from the service layer. They are not
 * persistent entities — every number is computed in `src/lib/mock/build-admin.ts`
 * from the seeded database, so the dashboard can never drift from the data it
 * summarises (brief §11: KPIs computed, never typed by hand).
 */
import type { BookingStatus, DepartureStatus, Localized } from "./index";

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
