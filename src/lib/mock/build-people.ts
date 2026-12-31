import { faker } from "@faker-js/faker";
import type {
  Booking,
  Customer,
  Invoice,
  Payment,
  Refund,
  Review,
  Traveler,
  Departure,
  Tour,
} from "@/lib/schemas";
import { SEED } from "./build-catalog";
import { addDays, daysAgoISO, isoDate, isoDateTime, today } from "./dates";

const customers: Customer[] = [];
const travelers: Traveler[] = [];
const bookings: Booking[] = [];
const payments: Payment[] = [];
const refunds: Refund[] = [];
const invoices: Invoice[] = [];
const reviews: Review[] = [];

/** The two demo users the brief names (§11). */
export const DEMO_TRAVELER_ID = "cus-sara-ahmadi";
export const DEMO_ADMIN_ID = "staff-daniel";

function tierFor(ltvCents: number): Customer["tier"] {
  if (ltvCents > 1_500_000) return "nomad-elite";
  if (ltvCents > 500_000) return "voyager";
  return "explorer";
}

function bookingRef(n: number): string {
  return `KRN-${n.toString(36).toUpperCase().padStart(5, "0")}${faker.string.alpha({ length: 2, casing: "upper" })}`;
}

export function buildPeople(tours: Tour[], departures: Departure[]) {
  faker.seed(SEED + 2);
  customers.length = 0;
  travelers.length = 0;
  bookings.length = 0;
  payments.length = 0;
  refunds.length = 0;
  invoices.length = 0;
  reviews.length = 0;

  /* ---------------------------------------------------- the demo traveler */
  const saraCreatedAt = daysAgoISO(760);
  customers.push({
    id: DEMO_TRAVELER_ID,
    firstName: "Sara",
    lastName: "Ahmadi",
    email: "sara.ahmadi@example.com",
    country: "IR",
    phone: "+98 912 000 0000",
    tier: "voyager",
    ltvCents: 2_340_000,
    tags: ["repeat", "persian-speaking", "wine"],
    language: "fa",
    createdAt: saraCreatedAt,
    marketingOptIn: true,
  });
  travelers.push({
    id: "trav-sara",
    customerId: DEMO_TRAVELER_ID,
    firstName: "Sara",
    lastName: "Ahmadi",
    relationship: "self",
    dateOfBirth: "1988-05-14",
    nationality: "IR",
    passportLast4: "4821",
    passportExpiry: isoDate(addDays(today(), 420)),
    dietary: "vegetarian",
  });
  travelers.push({
    id: "trav-omid",
    customerId: DEMO_TRAVELER_ID,
    firstName: "Omid",
    lastName: "Ahmadi",
    relationship: "partner",
    dateOfBirth: "1986-11-02",
    nationality: "IR",
    passportLast4: "7734",
    // Expires in ~5 months: the UI must flag it (< 6 months after return).
    passportExpiry: isoDate(addDays(today(), 150)),
  });

  /* ---------------------------------------------- 149 generated customers */
  for (let index = 0; index < 149; index += 1) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const ltvCents = faker.number.int({ min: 80_000, max: 3_200_000 });
    customers.push({
      id: `cus-${index + 1}`,
      firstName,
      lastName,
      email: faker.internet.email({ firstName, lastName }).toLowerCase(),
      country: faker.location.countryCode("alpha-2"),
      phone: faker.phone.number({ style: "international" }),
      tier: tierFor(ltvCents),
      ltvCents,
      tags: faker.helpers.arrayElement([[], ["repeat"], ["vip"], ["group"], ["early-bird"]]),
      language: faker.helpers.arrayElement(["en", "fa"] as const),
      createdAt: daysAgoISO(faker.number.int({ min: 30, max: 1200 })),
      marketingOptIn: faker.datatype.boolean(),
    });
    travelers.push({
      id: `trav-${index + 1}`,
      customerId: `cus-${index + 1}`,
      firstName,
      lastName,
      relationship: "self",
      dateOfBirth: faker.date.birthdate({ min: 22, max: 70, mode: "age" }).toISOString().slice(0, 10),
      nationality: faker.location.countryCode("alpha-2"),
      passportLast4: faker.string.numeric(4),
      passportExpiry: isoDate(addDays(today(), faker.number.int({ min: 60, max: 2000 }))),
    });
  }

  /* ------------------------------------------------- 320 generated bookings */
  const published = tours.filter((tour) => tour.published);
  for (let index = 0; index < 320; index += 1) {
    const tour = published[index % published.length];
    const tourDepartures = departures.filter((d) => d.tourId === tour.id);
    const departure = tourDepartures[index % Math.max(1, tourDepartures.length)] ?? null;
    const customer = customers[(index * 3) % customers.length];
    const adults = faker.number.int({ min: 1, max: 4 });
    const children = faker.number.int({ min: 0, max: 2 });
    const perPerson = departure?.priceCents ?? tour.basePriceCents;
    const totalCents = perPerson * adults + Math.round(perPerson * 0.65) * children;
    // Past 18 months (60%) or upcoming (40%).
    const createdDaysAgo =
      index % 5 < 3
        ? faker.number.int({ min: 30, max: 540 })
        : faker.number.int({ min: 1, max: 90 });
    const createdAt = isoDateTime(addDays(today(), -createdDaysAgo));
    const isPast = createdDaysAgo > 120;
    const status: Booking["status"] = isPast
      ? faker.helpers.weightedArrayElement([
          { value: "completed" as const, weight: 8 },
          { value: "cancelled" as const, weight: 2 },
        ])
      : faker.helpers.weightedArrayElement([
          { value: "pending" as const, weight: 2 },
          { value: "confirmed" as const, weight: 3 },
          { value: "deposit-paid" as const, weight: 3 },
          { value: "fully-paid" as const, weight: 4 },
          { value: "cancelled" as const, weight: 1 },
        ]);
    const paidCents =
      status === "fully-paid" || status === "completed"
        ? totalCents
        : status === "deposit-paid"
          ? Math.round((totalCents * 20) / 100)
          : status === "pending"
            ? 0
            : Math.round((totalCents * 20) / 100);

    bookings.push({
      id: `bkg-${index + 1}`,
      ref: bookingRef(index + 1),
      tourId: tour.id,
      departureId: departure?.id ?? null,
      customerId: customer.id,
      status,
      adults,
      children,
      infants: faker.number.int({ min: 0, max: 1 }),
      totalCents,
      paidCents,
      currency: "USD",
      channel: faker.helpers.arrayElement(["direct", "organic", "paid", "agent", "referral"] as const),
      couponCode: index % 6 === 0 ? faker.helpers.arrayElement(["KARVAN10", "SAFAR20", "EARLY27"]) : null,
      createdAt,
      updatedAt: createdAt,
    });

    if (paidCents > 0) {
      payments.push({
        id: `pay-${index + 1}`,
        bookingId: `bkg-${index + 1}`,
        amountCents: paidCents,
        currency: "USD",
        method: faker.helpers.arrayElement(["card", "paypal", "bank-transfer"] as const),
        status: "succeeded",
        createdAt,
      });
    }

    // Invoices for fully paid bookings. A few stay draft/sent so the admin
    // mark-sent and mark-paid actions are reachable in the demo data.
    if (status === "fully-paid" || status === "completed") {
      invoices.push({
        id: `inv-${index + 1}`,
        number: `INV-${20400 + index}`,
        bookingId: `bkg-${index + 1}`,
        customerId: customer.id,
        amountCents: totalCents,
        status: index % 5 === 0 ? "sent" : index % 7 === 3 ? "draft" : "paid",
        dueDate: isoDate(addDays(new Date(createdAt), 14)),
        issuedAt: createdAt,
      });
    }
  }

  // Sara's upcoming trip ~23 days out (brief §11), so /account has a countdown.
  const saraTour = published[0];
  const saraDeparture = departures.find(
    (d) => d.tourId === saraTour.id && d.status !== "sold-out",
  );
  bookings.push({
    id: "bkg-sara-upcoming",
    ref: "KRN-8H4T2Q",
    tourId: saraTour.id,
    departureId: saraDeparture?.id ?? null,
    customerId: DEMO_TRAVELER_ID,
    status: "deposit-paid",
    adults: 2,
    children: 0,
    infants: 0,
    totalCents: 856_000,
    paidCents: 171_200,
    currency: "USD",
    channel: "direct",
    couponCode: "KARVAN10",
    createdAt: daysAgoISO(23),
    updatedAt: daysAgoISO(1),
  });

  // A handful of refunds awaiting approval.
  for (let index = 0; index < 30; index += 1) {
    const booking = bookings[index * 7 % bookings.length];
    refunds.push({
      id: `ref-${index + 1}`,
      bookingId: booking.id,
      amountCents: Math.round(booking.totalCents * 0.3),
      reason: faker.helpers.arrayElement([
        "Change of plans",
        "Medical",
        "Duplicate booking",
        "Tour rescheduled",
      ]),
      status: faker.helpers.weightedArrayElement([
        { value: "requested" as const, weight: 3 },
        { value: "approved" as const, weight: 3 },
        { value: "rejected" as const, weight: 1 },
        { value: "paid" as const, weight: 3 },
      ]),
      createdAt: daysAgoISO(faker.number.int({ min: 1, max: 200 })),
    });
  }

  return { customers, travelers, bookings, payments, refunds, invoices };
}

export function buildReviews(tours: Tour[]) {
  faker.seed(SEED + 3);
  reviews.length = 0;
  const published = tours.filter((tour) => tour.published);

  for (let index = 0; index < 900; index += 1) {
    const tour = published[index % published.length];
    // Realistic distribution: mostly 4–5★.
    const rating = faker.helpers.weightedArrayElement([
      { value: 5, weight: 55 },
      { value: 4, weight: 30 },
      { value: 3, weight: 10 },
      { value: 2, weight: 3 },
      { value: 1, weight: 2 },
    ]);
    const customer = customers[(index * 5 + 1) % customers.length];
    const hasVideo = index === 0 || index === 4;
    reviews.push({
      id: `rev-${index + 1}`,
      tourId: tour.id,
      customerId: customer.id,
      bookingId: null,
      rating,
      categories: {
        guide: Math.min(5, Math.max(1, rating + faker.number.int({ min: -1, max: 1 }))),
        accommodation: Math.min(5, Math.max(1, rating + faker.number.int({ min: -1, max: 1 }))),
        value: Math.min(5, Math.max(1, rating + faker.number.int({ min: -1, max: 1 }))),
        itinerary: Math.min(5, Math.max(1, rating)),
      },
      title: faker.helpers.arrayElement([
        "Exactly as described, and then some",
        "Worth every hour of the flight",
        "A well-paced trip with a genuinely good guide",
        "Beautiful, but the hotel was a step below",
        "The best-organised tour we have taken",
      ]),
      body: faker.helpers.arrayElement([
        "The pacing was right: early starts when they mattered, and real free time when they didn't. Our guide knew the quiet hours at every site.",
        "Everything was handled, including the things we did not think to ask about. The hotels were better than the photos.",
        "Small group, no queuing, and a guide who clearly lives there. We would book with Karvan again.",
        "Only note: the transfer on day one took longer than expected. Everything after that was excellent.",
      ]),
      language: faker.helpers.arrayElement(["en", "fa"] as const),
      photos: hasVideo ? [tour.images[0]] : index % 5 === 0 ? [tour.images[1]] : [],
      video: hasVideo ? `/videos/review-${index === 0 ? 1 : 2}.mp4` : null,
      operatorReply:
        index % 4 === 0
          ? "Thank you for the kind words — we will pass them to your guide. See you on the next one."
          : null,
      status: "published",
      helpfulVotes: faker.number.int({ min: 0, max: 64 }),
      createdAt: daysAgoISO(faker.number.int({ min: 3, max: 600 })),
    });
  }

  // Compute tour rating from its reviews (never typed by hand — brief §11).
  for (const tour of tours) {
    const tourReviews = reviews.filter((review) => review.tourId === tour.id);
    if (tourReviews.length === 0) {
      tour.ratingAvg = 0;
      tour.ratingCount = 0;
      continue;
    }
    const sum = tourReviews.reduce((total, review) => total + review.rating, 0);
    tour.ratingAvg = Math.round((sum / tourReviews.length) * 10) / 10;
    tour.ratingCount = tourReviews.length;
  }

  return reviews;
}
