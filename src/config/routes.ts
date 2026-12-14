/**
 * Karvan — single route registry.
 *
 * This file is the one place a route is declared. It feeds:
 *  - the Demo Navigator (grouped list of every page)
 *  - `app/sitemap.ts` (only `public` + `seo: true` routes)
 *  - `scripts/qa/screens.ts` and `scripts/qa/a11y.ts`
 *  - the human sitemap at `/[locale]/sitemap`
 *
 * Adding a page means adding it here first; a route that is not in this
 * file is not considered part of the template.
 */

export type RouteGroup =
  | "site"
  | "booking"
  | "auth"
  | "account"
  | "admin"
  | "system";

export type RouteKind = "static" | "dynamic";

export interface RouteDef {
  /** Path inside a locale segment, always starting with "/". */
  path: string;
  group: RouteGroup;
  /** Human label, translated through the `routes` namespace. */
  labelKey: string;
  kind?: RouteKind;
  /** Included in sitemap.ts and in the human sitemap page. */
  seo?: boolean;
  /** Needs a signed-in traveler. */
  requiresAuth?: boolean;
  /** Needs an ops role. */
  requiresRole?: boolean;
  /** Shown in the Demo Navigator. Defaults to true. */
  demo?: boolean;
  /** Rendered by the screenshot QA in the "key pages" matrix. */
  keyPage?: boolean;
  /** Example params used by QA and by the demo navigator preview links. */
  sampleParams?: Record<string, string>;
}

export const routes: RouteDef[] = [
  /* ---------------------------------------------------------------- site */
  { path: "/", group: "site", labelKey: "home", seo: true, keyPage: true },
  { path: "/tours", group: "site", labelKey: "tours", seo: true, keyPage: true },
  {
    path: "/tours/[slug]",
    group: "site",
    labelKey: "tourDetail",
    kind: "dynamic",
    seo: true,
    keyPage: true,
    sampleParams: { slug: "kyoto-autumn-lanterns" },
  },
  { path: "/destinations", group: "site", labelKey: "destinations", seo: true },
  {
    path: "/destinations/[slug]",
    group: "site",
    labelKey: "destinationDetail",
    kind: "dynamic",
    seo: true,
    sampleParams: { slug: "kyoto" },
  },
  {
    path: "/travel-styles/[slug]",
    group: "site",
    labelKey: "travelStyle",
    kind: "dynamic",
    seo: true,
    sampleParams: { slug: "adventure" },
  },
  { path: "/deals", group: "site", labelKey: "deals", seo: true },
  { path: "/plan-a-trip", group: "site", labelKey: "planATrip", seo: true },
  { path: "/compare", group: "site", labelKey: "compare", seo: true },
  { path: "/track-booking", group: "site", labelKey: "trackBooking", seo: true },
  { path: "/journal", group: "site", labelKey: "journal", seo: true },
  {
    path: "/journal/[slug]",
    group: "site",
    labelKey: "journalArticle",
    kind: "dynamic",
    seo: true,
    sampleParams: { slug: "how-to-pack-for-a-desert-crossing" },
  },
  { path: "/about", group: "site", labelKey: "about", seo: true },
  { path: "/contact", group: "site", labelKey: "contact", seo: true },
  { path: "/help", group: "site", labelKey: "help", seo: true },
  {
    path: "/help/[category]/[article]",
    group: "site",
    labelKey: "helpArticle",
    kind: "dynamic",
    seo: true,
    sampleParams: { category: "booking", article: "how-to-change-my-dates" },
  },
  { path: "/gift-cards", group: "site", labelKey: "giftCards", seo: true },
  { path: "/partners", group: "site", labelKey: "partners", seo: true },
  { path: "/careers", group: "site", labelKey: "careers", seo: true },
  { path: "/legal/terms", group: "site", labelKey: "terms", seo: true },
  { path: "/legal/privacy", group: "site", labelKey: "privacy", seo: true },
  { path: "/legal/cookies", group: "site", labelKey: "cookies", seo: true },
  {
    path: "/legal/booking-conditions",
    group: "site",
    labelKey: "bookingConditions",
    seo: true,
  },
  { path: "/credits", group: "site", labelKey: "credits", seo: true },
  { path: "/sitemap", group: "site", labelKey: "sitemap", seo: true },
  {
    path: "/design-system",
    group: "site",
    labelKey: "designSystem",
    demo: true,
  },

  /* ------------------------------------------------------------- booking */
  {
    path: "/checkout",
    group: "booking",
    labelKey: "checkout",
    keyPage: true,
  },
  {
    path: "/checkout/success/[ref]",
    group: "booking",
    labelKey: "checkoutSuccess",
    kind: "dynamic",
    sampleParams: { ref: "KRN-8H4T2Q" },
  },
  { path: "/checkout/failed", group: "booking", labelKey: "checkoutFailed" },

  /* ---------------------------------------------------------------- auth */
  { path: "/login", group: "auth", labelKey: "login" },
  { path: "/register", group: "auth", labelKey: "register" },
  { path: "/forgot-password", group: "auth", labelKey: "forgotPassword" },
  { path: "/reset-password", group: "auth", labelKey: "resetPassword" },
  { path: "/verify-email", group: "auth", labelKey: "verifyEmail" },
  { path: "/two-factor", group: "auth", labelKey: "twoFactor" },
  { path: "/magic-link", group: "auth", labelKey: "magicLink" },
  { path: "/onboarding", group: "auth", labelKey: "onboarding" },

  /* ------------------------------------------------------------- account */
  {
    path: "/account",
    group: "account",
    labelKey: "accountOverview",
    requiresAuth: true,
    keyPage: true,
  },
  {
    path: "/account/trips",
    group: "account",
    labelKey: "accountTrips",
    requiresAuth: true,
  },
  {
    path: "/account/trips/[ref]",
    group: "account",
    labelKey: "accountTripDetail",
    kind: "dynamic",
    requiresAuth: true,
    keyPage: true,
    sampleParams: { ref: "KRN-8H4T2Q" },
  },
  {
    path: "/account/wishlist",
    group: "account",
    labelKey: "accountWishlist",
    requiresAuth: true,
  },
  {
    path: "/account/wishlist/[collection]",
    group: "account",
    labelKey: "accountWishlistCollection",
    kind: "dynamic",
    requiresAuth: true,
    sampleParams: { collection: "japan-2027" },
  },
  {
    path: "/account/payments",
    group: "account",
    labelKey: "accountPayments",
    requiresAuth: true,
  },
  {
    path: "/account/rewards",
    group: "account",
    labelKey: "accountRewards",
    requiresAuth: true,
  },
  {
    path: "/account/reviews",
    group: "account",
    labelKey: "accountReviews",
    requiresAuth: true,
  },
  {
    path: "/account/travelers",
    group: "account",
    labelKey: "accountTravelers",
    requiresAuth: true,
  },
  {
    path: "/account/messages",
    group: "account",
    labelKey: "accountMessages",
    requiresAuth: true,
  },
  {
    path: "/account/messages/[thread]",
    group: "account",
    labelKey: "accountMessageThread",
    kind: "dynamic",
    requiresAuth: true,
    sampleParams: { thread: "trip-kyoto-2027" },
  },
  {
    path: "/account/notifications",
    group: "account",
    labelKey: "accountNotifications",
    requiresAuth: true,
  },
  {
    path: "/account/settings/profile",
    group: "account",
    labelKey: "accountSettingsProfile",
    requiresAuth: true,
  },
  {
    path: "/account/settings/security",
    group: "account",
    labelKey: "accountSettingsSecurity",
    requiresAuth: true,
  },
  {
    path: "/account/settings/preferences",
    group: "account",
    labelKey: "accountSettingsPreferences",
    requiresAuth: true,
  },
  {
    path: "/account/settings/privacy",
    group: "account",
    labelKey: "accountSettingsPrivacy",
    requiresAuth: true,
  },

  /* --------------------------------------------------------------- admin */
  {
    path: "/admin",
    group: "admin",
    labelKey: "adminDashboard",
    requiresAuth: true,
    requiresRole: true,
    keyPage: true,
  },
  {
    path: "/admin/reports",
    group: "admin",
    labelKey: "adminReports",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/bookings",
    group: "admin",
    labelKey: "adminBookings",
    requiresAuth: true,
    requiresRole: true,
    keyPage: true,
  },
  {
    path: "/admin/bookings/calendar",
    group: "admin",
    labelKey: "adminBookingsCalendar",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/bookings/board",
    group: "admin",
    labelKey: "adminBookingsBoard",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/bookings/new",
    group: "admin",
    labelKey: "adminBookingNew",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/bookings/[ref]",
    group: "admin",
    labelKey: "adminBookingDetail",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { ref: "KRN-8H4T2Q" },
  },
  {
    path: "/admin/bookings/[ref]/edit",
    group: "admin",
    labelKey: "adminBookingEdit",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { ref: "KRN-8H4T2Q" },
  },
  {
    path: "/admin/departures",
    group: "admin",
    labelKey: "adminDepartures",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/departures/calendar",
    group: "admin",
    labelKey: "adminDeparturesCalendar",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/departures/[id]",
    group: "admin",
    labelKey: "adminDepartureDetail",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "dep-kyoto-2027-04-04" },
  },
  {
    path: "/admin/leads",
    group: "admin",
    labelKey: "adminLeads",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/leads/[id]",
    group: "admin",
    labelKey: "adminLeadDetail",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "lead-1042" },
  },
  {
    path: "/admin/tours",
    group: "admin",
    labelKey: "adminTours",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/tours/new",
    group: "admin",
    labelKey: "adminTourNew",
    requiresAuth: true,
    requiresRole: true,
    keyPage: true,
  },
  {
    path: "/admin/tours/[id]",
    group: "admin",
    labelKey: "adminTourOverview",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "tour-kyoto-autumn-lanterns" },
  },
  {
    path: "/admin/tours/[id]/edit",
    group: "admin",
    labelKey: "adminTourEdit",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "tour-kyoto-autumn-lanterns" },
  },
  {
    path: "/admin/destinations",
    group: "admin",
    labelKey: "adminDestinations",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/destinations/[id]",
    group: "admin",
    labelKey: "adminDestinationEdit",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "kyoto" },
  },
  {
    path: "/admin/extras",
    group: "admin",
    labelKey: "adminExtras",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/stays",
    group: "admin",
    labelKey: "adminStays",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/customers",
    group: "admin",
    labelKey: "adminCustomers",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/customers/segments",
    group: "admin",
    labelKey: "adminCustomerSegments",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/customers/[id]",
    group: "admin",
    labelKey: "adminCustomerDetail",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "cus-sara-ahmadi" },
  },
  {
    path: "/admin/reviews",
    group: "admin",
    labelKey: "adminReviews",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/support",
    group: "admin",
    labelKey: "adminSupport",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/support/[ticket]",
    group: "admin",
    labelKey: "adminSupportTicket",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { ticket: "SUP-2041" },
  },
  {
    path: "/admin/suppliers",
    group: "admin",
    labelKey: "adminSuppliers",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/suppliers/[id]",
    group: "admin",
    labelKey: "adminSupplierDetail",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "sup-ryokan-higashiyama" },
  },
  {
    path: "/admin/guides",
    group: "admin",
    labelKey: "adminGuides",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/agents",
    group: "admin",
    labelKey: "adminAgents",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/promotions",
    group: "admin",
    labelKey: "adminPromotions",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/promotions/new",
    group: "admin",
    labelKey: "adminPromotionNew",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/gift-cards",
    group: "admin",
    labelKey: "adminGiftCards",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/referrals",
    group: "admin",
    labelKey: "adminReferrals",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/banners",
    group: "admin",
    labelKey: "adminBanners",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/payments",
    group: "admin",
    labelKey: "adminPayments",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/refunds",
    group: "admin",
    labelKey: "adminRefunds",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/invoices",
    group: "admin",
    labelKey: "adminInvoices",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/invoices/new",
    group: "admin",
    labelKey: "adminInvoiceNew",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/invoices/[id]",
    group: "admin",
    labelKey: "adminInvoiceDetail",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "INV-20418" },
  },
  {
    path: "/admin/payouts",
    group: "admin",
    labelKey: "adminPayouts",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/finance/reports",
    group: "admin",
    labelKey: "adminFinanceReports",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/content/journal",
    group: "admin",
    labelKey: "adminContentJournal",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/content/journal/[id]",
    group: "admin",
    labelKey: "adminContentJournalEditor",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "post-desert-crossing" },
  },
  {
    path: "/admin/content/pages",
    group: "admin",
    labelKey: "adminContentPages",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/content/faqs",
    group: "admin",
    labelKey: "adminContentFaqs",
    requiresAuth: true,
    requiresRole: true,
  },
  {
    path: "/admin/content/media",
    group: "admin",
    labelKey: "adminContentMedia",
    requiresAuth: true,
    requiresRole: true,
  },
  ...[
    "general",
    "branding",
    "localization",
    "booking-rules",
    "payments",
    "taxes",
    "notifications",
    "email-templates",
    "team",
    "roles",
    "integrations",
    "api",
    "audit-log",
    "billing",
    "profile",
    "security",
  ].map<RouteDef>((slug) => ({
    path: `/admin/settings/${slug}`,
    group: "admin",
    labelKey: `adminSettings_${slug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}`,
    requiresAuth: true,
    requiresRole: true,
  })),
  {
    path: "/admin/settings/email-templates/[id]",
    group: "admin",
    labelKey: "adminSettingsEmailTemplateEditor",
    kind: "dynamic",
    requiresAuth: true,
    requiresRole: true,
    sampleParams: { id: "booking-confirmation" },
  },

  /* -------------------------------------------------------------- system */
  { path: "/maintenance", group: "system", labelKey: "maintenance" },
  { path: "/coming-soon", group: "system", labelKey: "comingSoon" },
  { path: "/offline", group: "system", labelKey: "offline" },
];

/** Routes that appear in the sitemap and the human sitemap page. */
export const seoRoutes = routes.filter((route) => route.seo);

/** Routes the screenshot QA renders in the full matrix. */
export const keyRoutes = routes.filter((route) => route.keyPage);

export const routesByGroup = routes.reduce<Record<RouteGroup, RouteDef[]>>(
  (acc, route) => {
    acc[route.group] = [...(acc[route.group] ?? []), route];
    return acc;
  },
  { site: [], booking: [], auth: [], account: [], admin: [], system: [] },
);

/** Replaces `[param]` segments with the route's sample params. */
export function hrefFor(
  route: RouteDef,
  params: Record<string, string> = {},
): string {
  return route.path.replace(/\[([^\]]+)\]/g, (_, name: string) => {
    const value = params[name] ?? route.sampleParams?.[name];
    if (!value) {
      throw new Error(`Route ${route.path} needs a value for "${name}"`);
    }
    return value;
  });
}
