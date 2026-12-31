import { z } from "zod";

/* ------------------------------------------------------------------ enums */

export const regionSchema = z.enum([
  "asia",
  "europe",
  "mena",
  "africa",
  "americas",
  "oceania",
]);
export type Region = z.infer<typeof regionSchema>;

export const travelStyleSchema = z.enum([
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
]);
export type TravelStyle = z.infer<typeof travelStyleSchema>;

export const groupTypeSchema = z.enum(["small-group", "private", "family"]);
export type GroupType = z.infer<typeof groupTypeSchema>;

export const monthSchema = z.number().int().min(1).max(12);

/* ------------------------------------------------------------- i18n text */

export const localizedSchema = z.object({
  en: z.string().min(1),
  fa: z.string().min(1),
});
export type Localized = z.infer<typeof localizedSchema>;

/* ------------------------------------------------------------ destination */

export const climateMonthSchema = z.object({
  month: monthSchema,
  /** Average high in °C. */
  tempC: z.number(),
  /** Average rainfall in mm. */
  rainMm: z.number(),
  /** 1–5, how busy the month usually is. */
  crowd: z.number().int().min(1).max(5),
});
export type ClimateMonth = z.infer<typeof climateMonthSchema>;

export const destinationSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: localizedSchema,
  country: localizedSchema,
  /** ISO 3166-1 alpha-2, drives the flag icon. */
  countryCode: z.string().length(2),
  region: regionSchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  currency: z.string().length(3),
  language: localizedSchema,
  timezone: z.string().min(1),
  bestMonths: z.array(monthSchema).min(1),
  visaNote: localizedSchema,
  summary: localizedSchema,
  climate: z.array(climateMonthSchema).length(12),
  /** Image manifest ids: index 0 is the cover, 1–5 the gallery. */
  images: z.array(z.string()).min(1),
});
export type Destination = z.infer<typeof destinationSchema>;

/* ------------------------------------------------------------------ tour */

export const mealSchema = z.enum(["breakfast", "lunch", "dinner"]);

export const itineraryStopSchema = z.object({
  name: localizedSchema,
  lat: z.number(),
  lng: z.number(),
});

export const itineraryDaySchema = z.object({
  day: z.number().int().min(1),
  title: localizedSchema,
  description: localizedSchema,
  stops: z.array(itineraryStopSchema),
  meals: z.array(mealSchema),
  /** Stay id, if the night is at a property in the Stays directory. */
  stayId: z.string().nullable(),
  image: z.string(),
});
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;

export const tourSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: localizedSchema,
  summary: localizedSchema,
  destinationId: z.string(),
  /** Extra destinations covered beyond the main one. */
  destinationIds: z.array(z.string()),
  style: travelStyleSchema,
  groupType: groupTypeSchema,
  /** 1 (easy) … 5 (challenging). */
  activityLevel: z.number().int().min(1).max(5),
  languages: z.array(z.string()),
  startCity: localizedSchema,
  endCity: localizedSchema,
  durationDays: z.number().int().min(1),
  durationNights: z.number().int().min(0),
  maxTravelersPerBooking: z.number().int().min(1),
  /** "Signature" premium tier — gold sheen + stamp in the UI. */
  signature: z.boolean(),
  published: z.boolean(),
  /** Base price in USD minor units (cents) per adult. */
  basePriceCents: z.number().int().min(0),
  /** Child price as a percentage of adult price (0–100). */
  childPercent: z.number().int().min(0).max(100),
  infantPercent: z.number().int().min(0).max(100),
  /** Single room supplement in USD minor units. */
  singleSupplementCents: z.number().int().min(0),
  discountPercent: z.number().int().min(0).max(90),
  depositPercent: z.number().int().min(0).max(100),
  highlights: z.array(localizedSchema),
  itinerary: z.array(itineraryDaySchema),
  inclusions: z.array(localizedSchema),
  exclusions: z.array(localizedSchema),
  /** Designer's note shown on the detail page. */
  designerNote: localizedSchema,
  designerId: z.string(),
  images: z.array(z.string()).min(1),
  createdAt: z.string().datetime(),
  ratingAvg: z.number().min(0).max(5),
  ratingCount: z.number().int().min(0),
  /** Tags like "best-seller", "new", "last-minute". */
  badges: z.array(z.string()),
});
export type Tour = z.infer<typeof tourSchema>;

/* ------------------------------------------------------------ departure */

export const departureStatusSchema = z.enum([
  "guaranteed",
  "few-seats",
  "sold-out",
  "waitlist",
  "on-request",
]);
export type DepartureStatus = z.infer<typeof departureStatusSchema>;

export const departureSchema = z.object({
  id: z.string(),
  tourId: z.string(),
  /** ISO date (YYYY-MM-DD) of the first day. */
  startDate: z.string(),
  capacity: z.number().int().min(1),
  sold: z.number().int().min(0),
  held: z.number().int().min(0),
  waitlist: z.number().int().min(0),
  /** Price override in USD minor units; null means tour base price. */
  priceCents: z.number().int().nullable(),
  status: departureStatusSchema,
  guideId: z.string().nullable(),
});
export type Departure = z.infer<typeof departureSchema>;

/* -------------------------------------------------------------- stay/extras */

export const staySchema = z.object({
  id: z.string(),
  name: localizedSchema,
  destinationId: z.string(),
  stars: z.number().int().min(1).max(5),
  roomType: localizedSchema,
  amenities: z.array(z.string()),
  rating: z.number().min(0).max(5),
  images: z.array(z.string()),
});
export type Stay = z.infer<typeof staySchema>;

export const extraSchema = z.object({
  id: z.string(),
  name: localizedSchema,
  category: z.enum(["insurance", "transfer", "activity", "upgrade", "night"]),
  /** Price in USD minor units, per person. */
  priceCents: z.number().int().min(0),
  description: localizedSchema,
  image: z.string(),
});
export type Extra = z.infer<typeof extraSchema>;

/* -------------------------------------------------------------- customer */

export const tierSchema = z.enum(["explorer", "voyager", "nomad-elite"]);
export type Tier = z.infer<typeof tierSchema>;

export const customerSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  country: z.string().length(2),
  phone: z.string(),
  tier: tierSchema,
  /** Lifetime value in USD minor units. */
  ltvCents: z.number().int().min(0),
  tags: z.array(z.string()),
  language: z.enum(["en", "fa"]),
  createdAt: z.string().datetime(),
  marketingOptIn: z.boolean(),
});
export type Customer = z.infer<typeof customerSchema>;

export const travelerSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  relationship: z.enum(["self", "partner", "child", "parent", "friend"]),
  dateOfBirth: z.string(),
  nationality: z.string().length(2),
  /** Masked in the UI; the mock stores the last 4 only. */
  passportLast4: z.string().length(4),
  passportExpiry: z.string(),
  dietary: z.string().optional(),
});
export type Traveler = z.infer<typeof travelerSchema>;

/* --------------------------------------------------------------- booking */

export const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "deposit-paid",
  "fully-paid",
  "completed",
  "cancelled",
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

/**
 * Declared before `bookingSchema` on purpose: the booking row stores how it was
 * paid, and `z.object({...})` evaluates its shape immediately, so a `const`
 * declared further down the file would be in its temporal dead zone.
 */
export const paymentMethodSchema = z.enum([
  "card",
  "paypal",
  "apple-pay",
  "google-pay",
  "bank-transfer",
  "usdt",
]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const bookingSchema = z.object({
  id: z.string(),
  ref: z.string(),
  tourId: z.string(),
  departureId: z.string().nullable(),
  customerId: z.string(),
  status: bookingStatusSchema,
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  infants: z.number().int().min(0),
  /** Total in USD minor units. */
  totalCents: z.number().int().min(0),
  paidCents: z.number().int().min(0),
  currency: z.string().length(3),
  channel: z.enum(["direct", "organic", "paid", "agent", "referral"]),
  couponCode: z.string().nullable(),
  /**
   * Optional so the seed stays valid: bookings made in `/checkout` record how
   * the deposit was taken and which add-ons were bought, the 321 seeded rows
   * predate both fields (Phase 5).
   */
  paymentMethod: paymentMethodSchema.optional(),
  extraIds: z.array(z.string()).optional(),
  /** Set when the traveler cancels the booking from the account area. */
  cancellationReason: z.string().optional(),
  /** Internal ops note added in the admin booking edit form. */
  notes: z.string().optional(),
  /** File references attached to the booking in the ops console (demo: name + size only). */
  attachments: z
    .array(z.object({ id: z.string(), name: z.string(), sizeKb: z.number().int().min(0) }))
    .optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Booking = z.infer<typeof bookingSchema>;

/* ------------------------------------------------------- payment / refund */

export const paymentSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  amountCents: z.number().int(),
  currency: z.string().length(3),
  method: paymentMethodSchema,
  status: z.enum(["pending", "succeeded", "failed", "refunded"]),
  createdAt: z.string().datetime(),
});
export type Payment = z.infer<typeof paymentSchema>;

export const refundSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  amountCents: z.number().int().min(0),
  reason: z.string(),
  status: z.enum(["requested", "approved", "rejected", "paid"]),
  createdAt: z.string().datetime(),
});
export type Refund = z.infer<typeof refundSchema>;

export const invoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  bookingId: z.string().nullable(),
  customerId: z.string(),
  amountCents: z.number().int().min(0),
  status: z.enum(["draft", "sent", "paid", "overdue", "void"]),
  dueDate: z.string(),
  issuedAt: z.string().datetime(),
});
export type Invoice = z.infer<typeof invoiceSchema>;

/* --------------------------------------------------------------- review */

export const reviewSchema = z.object({
  id: z.string(),
  tourId: z.string(),
  customerId: z.string(),
  bookingId: z.string().nullable(),
  rating: z.number().min(1).max(5),
  categories: z.object({
    guide: z.number().min(1).max(5),
    accommodation: z.number().min(1).max(5),
    value: z.number().min(1).max(5),
    itinerary: z.number().min(1).max(5),
  }),
  title: z.string(),
  body: z.string(),
  language: z.enum(["en", "fa"]),
  photos: z.array(z.string()),
  /** Optional short video review; photos[0] is the poster when a video exists. */
  video: z.string().nullable(),
  operatorReply: z.string().nullable(),
  status: z.enum(["pending", "published", "hidden"]),
  helpfulVotes: z.number().int().min(0),
  createdAt: z.string().datetime(),
});
export type Review = z.infer<typeof reviewSchema>;

/* ------------------------------------------------- coupon / gift card */

export const couponSchema = z.object({
  id: z.string(),
  code: z.string(),
  kind: z.enum(["percent", "fixed", "free-extra"]),
  /** Percent off for `percent`, USD minor units for `fixed`. */
  value: z.number().int().min(0),
  minSpendCents: z.number().int().min(0),
  maxRedemptions: z.number().int().nullable(),
  redemptions: z.number().int().min(0),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  firstBookingOnly: z.boolean(),
  featured: z.boolean(),
  active: z.boolean(),
  description: localizedSchema,
});
export type Coupon = z.infer<typeof couponSchema>;

export const giftCardSchema = z.object({
  id: z.string(),
  code: z.string(),
  initialCents: z.number().int().min(0),
  balanceCents: z.number().int().min(0),
  design: z.string(),
  recipientName: z.string(),
  senderName: z.string(),
  status: z.enum(["active", "redeemed", "expired"]),
  createdAt: z.string().datetime(),
});
export type GiftCard = z.infer<typeof giftCardSchema>;

/* ------------------------------------------------------------------ lead */

export const leadSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  destination: z.string(),
  travelers: z.number().int().min(1),
  budgetCents: z.number().int().min(0),
  stage: z.enum(["new", "contacted", "proposal-sent", "negotiation", "won", "lost"]),
  valueCents: z.number().int().min(0),
  ownerId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Lead = z.infer<typeof leadSchema>;

/* ---------------------------------------------------- partners / staff */

export const supplierSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["hotel", "transport", "activity", "restaurant"]),
  destinationId: z.string(),
  rating: z.number().min(0).max(5),
  contactEmail: z.string().email(),
  paymentTerms: z.string(),
  contractEnds: z.string(),
  active: z.boolean(),
});
export type Supplier = z.infer<typeof supplierSchema>;

export const guideSchema = z.object({
  id: z.string(),
  name: z.string(),
  languages: z.array(z.string()),
  destinationId: z.string(),
  rating: z.number().min(0).max(5),
  tripsLed: z.number().int().min(0),
  active: z.boolean(),
});
export type Guide = z.infer<typeof guideSchema>;

export const agentSchema = z.object({
  id: z.string(),
  name: z.string(),
  company: z.string(),
  commissionPercent: z.number().min(0).max(50),
  bookingsCount: z.number().int().min(0),
  payoutPendingCents: z.number().int().min(0),
  active: z.boolean(),
});
export type Agent = z.infer<typeof agentSchema>;

export const staffRoleSchema = z.enum([
  "admin",
  "manager",
  "sales-agent",
  "operations",
  "support",
  "finance",
  "content-editor",
]);
export type StaffRole = z.infer<typeof staffRoleSchema>;

export const staffSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: staffRoleSchema,
  status: z.enum(["active", "invited", "suspended"]),
  twoFactor: z.boolean(),
  lastActiveAt: z.string().datetime(),
});
export type Staff = z.infer<typeof staffSchema>;

/* --------------------------------------------------- support & content */

export const supportThreadSchema = z.object({
  id: z.string(),
  ref: z.string(),
  subject: z.string(),
  customerId: z.string(),
  bookingId: z.string().nullable(),
  status: z.enum(["open", "pending", "resolved"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  assigneeId: z.string().nullable(),
  messages: z.array(
    z.object({
      id: z.string(),
      author: z.enum(["customer", "agent"]),
      body: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
  createdAt: z.string().datetime(),
});
export type SupportThread = z.infer<typeof supportThreadSchema>;

export const journalPostSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: localizedSchema,
  excerpt: localizedSchema,
  category: z.string(),
  authorId: z.string(),
  readMinutes: z.number().int().min(1),
  coverImage: z.string(),
  publishedAt: z.string().datetime(),
  featured: z.boolean(),
});
export type JournalPost = z.infer<typeof journalPostSchema>;

export const helpArticleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: z.string(),
  title: localizedSchema,
  body: localizedSchema,
  updatedAt: z.string().datetime(),
  helpful: z.number().int().min(0),
  notHelpful: z.number().int().min(0),
});
export type HelpArticle = z.infer<typeof helpArticleSchema>;

export const faqSchema = z.object({
  id: z.string(),
  category: z.string(),
  question: localizedSchema,
  answer: localizedSchema,
  order: z.number().int().min(0),
});
export type Faq = z.infer<typeof faqSchema>;

export const notificationSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  kind: z.enum(["booking", "payment", "deal", "system"]),
  title: localizedSchema,
  read: z.boolean(),
  createdAt: z.string().datetime(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const auditEventSchema = z.object({
  id: z.string(),
  actorId: z.string(),
  action: z.string(),
  entity: z.string(),
  entityId: z.string(),
  createdAt: z.string().datetime(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

export const currencyRateSchema = z.object({
  code: z.string().length(3),
  /** Units per 1 USD. */
  rate: z.number().positive(),
  symbol: z.string(),
  label: localizedSchema,
});
export type CurrencyRate = z.infer<typeof currencyRateSchema>;
