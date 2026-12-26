import type {
  AuditEvent,
  Coupon,
  CurrencyRate,
  Faq,
  GiftCard,
  Guide,
  HelpArticle,
  JournalPost,
  Lead,
  Notification,
  Staff,
  Supplier,
  SupportThread,
  Agent,
  Destination,
  Departure,
  Tour,
  Stay,
  Extra,
  Customer,
  Traveler,
  Booking,
  Payment,
  Refund,
  Invoice,
  Review,
} from "@/lib/schemas";
import { buildDestinations, buildTours, buildDepartures, SEED } from "./build-catalog";
import { buildPeople, buildReviews } from "./build-people";
import { buildPartners } from "./build-partners";
import {
  buildCommerce,
  buildCoupons,
  buildGiftCards,
  buildLeads,
  buildNotifications,
  buildSupport,
} from "./build-commerce";
import { STAY_SEEDS, EXTRA_SEEDS } from "./seeds/stays-extras";
import { buildAccount, type AccountData } from "./build-account";
import { CURRENCIES } from "@/lib/format";
import { daysAgoISO } from "./dates";

const L = (en: string, fa: string) => ({ en, fa });

export interface MockDatabase {
  destinations: Destination[];
  tours: Tour[];
  departures: Departure[];
  stays: Stay[];
  extras: Extra[];
  customers: Customer[];
  travelers: Traveler[];
  bookings: Booking[];
  payments: Payment[];
  refunds: Refund[];
  invoices: Invoice[];
  reviews: Review[];
  coupons: Coupon[];
  giftCards: GiftCard[];
  leads: Lead[];
  suppliers: Supplier[];
  guides: Guide[];
  agents: Agent[];
  staff: Staff[];
  threads: SupportThread[];
  journal: JournalPost[];
  help: HelpArticle[];
  faqs: Faq[];
  notifications: Notification[];
  audit: AuditEvent[];
  currencies: CurrencyRate[];
  /** Seeded traveler-area data (Phase 6). */
  account: AccountData;
}

function buildStays(): Stay[] {
  return STAY_SEEDS.map((seed) => ({
    id: seed.id,
    name: L(...seed.name),
    destinationId: seed.destinationId,
    stars: seed.stars,
    roomType: L(...seed.roomType),
    amenities: seed.amenities,
    rating: seed.rating,
    images: [`stay-${seed.id}-1`, `stay-${seed.id}-2`],
  }));
}

function buildExtras(): Extra[] {
  return EXTRA_SEEDS.map((seed) => ({
    id: seed.id,
    name: L(...seed.name),
    category: seed.category,
    priceCents: seed.priceCents,
    description: L(...seed.description),
    image: `extra-${seed.id}`,
  }));
}

function buildAudit(): AuditEvent[] {
  return Array.from({ length: 200 }, (_, index) => ({
    id: `audit-${index + 1}`,
    actorId: ["staff-daniel", "staff-mahsa", "staff-nima", "staff-elena"][index % 4],
    action: ["booking.status_changed", "invoice.created", "tour.published", "refund.approved"][index % 4],
    entity: ["booking", "invoice", "tour", "refund"][index % 4],
    entityId: `bkg-${index + 1}`,
    createdAt: daysAgoISO(index),
  }));
}

/** Builds the whole seeded database once; callers cache it. */
export function createDatabase(): MockDatabase {
  const destinations = buildDestinations();
  const tours = buildTours(destinations);
  const departures = buildDepartures(tours);
  const people = buildPeople(tours, departures);
  const reviews = buildReviews(tours);
  const partners = buildPartners();
  const commerce = buildCommerce();
  const sara = people.customers.find((item) => item.id === "cus-sara-ahmadi") ?? people.customers[0];
  const account = buildAccount(tours, people.bookings, departures, sara);

  return {
    destinations,
    tours,
    departures,
    stays: buildStays(),
    extras: buildExtras(),
    customers: people.customers,
    travelers: people.travelers,
    bookings: people.bookings,
    payments: people.payments,
    refunds: people.refunds,
    invoices: people.invoices,
    reviews,
    coupons: buildCoupons(),
    giftCards: buildGiftCards(),
    leads: buildLeads(),
    suppliers: partners.suppliers,
    guides: partners.guides,
    agents: partners.agents,
    staff: partners.staff,
    threads: buildSupport(),
    journal: commerce.journal,
    help: commerce.help,
    faqs: commerce.faqs,
    notifications: buildNotifications(),
    audit: buildAudit(),
    currencies: CURRENCIES,
    account,
  };
}

let cached: MockDatabase | null = null;

/** The process-wide seeded database (built lazily, once). */
export function getDatabase(): MockDatabase {
  if (!cached) cached = createDatabase();
  return cached;
}

export { SEED };
