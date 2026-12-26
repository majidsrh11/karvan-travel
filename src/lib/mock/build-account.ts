/**
 * Seeded traveler-area data for the demo account (Sara Ahmadi, `cus-sara-ahmadi`).
 *
 * Everything is derived from the seeded catalogue and dates (fixed faker seed,
 * relative to today) so the demo starts from the same state every time — the
 * same rule the rest of `src/lib/mock` follows.
 */
import type {
  AccountDocument,
  AccountPreferences,
  AccountProfile,
  AccountSecurity,
  AccountTransaction,
  MessageThread,
  NotificationPreference,
  Referral,
  RewardEntry,
  SavedCard,
  WishlistCollection,
  WishlistItem,
} from "@/lib/schemas/account";
import type { Booking, Customer, Departure, Tour } from "@/lib/schemas";
import { DEMO_TRAVELER_ID } from "./build-people";
import { addDays, daysAgoISO, isoDate, today } from "./dates";

const L = (en: string, fa: string) => ({ en, fa });

export interface AccountData {
  wishlistCollections: WishlistCollection[];
  wishlistItems: WishlistItem[];
  cards: SavedCard[];
  transactions: AccountTransaction[];
  rewardEntries: RewardEntry[];
  referral: Referral;
  documents: AccountDocument[];
  threads: MessageThread[];
  notificationPrefs: NotificationPreference;
  profile: AccountProfile;
  preferences: AccountPreferences;
  security: AccountSecurity;
}

export function buildAccount(
  tours: Tour[],
  bookings: Booking[],
  departures: Departure[],
  customer: Customer,
): AccountData {
  const published = tours.filter((tour) => tour.published);
  const pick = (index: number) => published[index % Math.max(1, published.length)];

  const japanTours = [
    published.find((tour) => tour.slug === "kyoto-autumn-lanterns"),
    published.find((tour) => tour.destinationId === pick(0).destinationId),
    pick(1),
    pick(2),
  ].filter((tour): tour is Tour => Boolean(tour));
  const uniqueJapan = japanTours.filter(
    (tour, index, list) => list.findIndex((item) => item.id === tour.id) === index,
  );

  const japanId = "col-japan-2027";
  const honeymoonId = "col-honeymoon";
  const silkId = "col-silk-road";

  const wishlistCollections: WishlistCollection[] = [
    {
      id: japanId,
      customerId: DEMO_TRAVELER_ID,
      slug: "japan-2027",
      name: "Japan 2027",
      description: "Spring temples, a ryokan night and the lantern tour we keep coming back to.",
      coverImages: uniqueJapan.slice(0, 3).map((tour) => tour.images[0]),
      shared: true,
      createdAt: daysAgoISO(64),
      updatedAt: daysAgoISO(3),
    },
    {
      id: honeymoonId,
      customerId: DEMO_TRAVELER_ID,
      slug: "honeymoon-ideas",
      name: "Honeymoon ideas",
      description: "Quiet islands and slow mornings for next autumn.",
      coverImages: [pick(4).images[0], pick(5).images[0], pick(6).images[0]],
      shared: false,
      createdAt: daysAgoISO(28),
      updatedAt: daysAgoISO(9),
    },
    {
      id: silkId,
      customerId: DEMO_TRAVELER_ID,
      slug: "silk-road",
      name: "Silk Road spring",
      description: "Isfahan, Yazd and the desert crossing.",
      coverImages: [pick(7).images[0], pick(8).images[0]],
      shared: false,
      createdAt: daysAgoISO(120),
      updatedAt: daysAgoISO(40),
    },
  ];

  const wishlistItems: WishlistItem[] = [
    {
      id: "wli-1",
      customerId: DEMO_TRAVELER_ID,
      collectionId: japanId,
      tourId: uniqueJapan[0]!.id,
      note: "Book the April departure.",
      priceDropAlert: true,
      priceAtAddCents: Math.round(uniqueJapan[0]!.basePriceCents * 1.12),
      addedAt: daysAgoISO(12),
    },
    {
      id: "wli-2",
      customerId: DEMO_TRAVELER_ID,
      collectionId: japanId,
      tourId: (uniqueJapan[1] ?? pick(2)).id,
      note: "Compare with the 10-day version.",
      priceDropAlert: true,
      priceAtAddCents: Math.round((uniqueJapan[1] ?? pick(2)).basePriceCents * 1.05),
      addedAt: daysAgoISO(8),
    },
    {
      id: "wli-3",
      customerId: DEMO_TRAVELER_ID,
      collectionId: honeymoonId,
      tourId: pick(4).id,
      note: "",
      priceDropAlert: false,
      priceAtAddCents: pick(4).basePriceCents,
      addedAt: daysAgoISO(20),
    },
    {
      id: "wli-4",
      customerId: DEMO_TRAVELER_ID,
      collectionId: honeymoonId,
      tourId: pick(5).id,
      note: "Beach half first.",
      priceDropAlert: true,
      priceAtAddCents: Math.round(pick(5).basePriceCents * 1.08),
      addedAt: daysAgoISO(15),
    },
    {
      id: "wli-5",
      customerId: DEMO_TRAVELER_ID,
      collectionId: silkId,
      tourId: pick(7).id,
      note: "",
      priceDropAlert: false,
      priceAtAddCents: pick(7).basePriceCents,
      addedAt: daysAgoISO(90),
    },
  ];

  const cards: SavedCard[] = [
    {
      id: "card-1",
      customerId: DEMO_TRAVELER_ID,
      brand: "visa",
      last4: "4242",
      holder: "SARA AHMADI",
      expiryMonth: 11,
      expiryYear: 2028,
      isDefault: true,
    },
    {
      id: "card-2",
      customerId: DEMO_TRAVELER_ID,
      brand: "mastercard",
      last4: "5100",
      holder: "SARA AHMADI",
      expiryMonth: 3,
      expiryYear: 2027,
      isDefault: false,
    },
  ];

  const saraBookings = bookings.filter((booking) => booking.customerId === DEMO_TRAVELER_ID);
  const transactions: AccountTransaction[] = saraBookings
    .filter((booking) => booking.paidCents > 0)
    .map((booking, index) => {
      const tour = tours.find((item) => item.id === booking.tourId);
      return {
        id: `txn-${booking.id}`,
        customerId: DEMO_TRAVELER_ID,
        label: tour ? tour.title : L("Trip payment", "پرداخت سفر"),
        reference: booking.ref,
        amountCents: booking.paidCents,
        currency: "USD",
        method: booking.paymentMethod ?? (index % 2 === 0 ? "card" : "paypal"),
        status: booking.status === "cancelled" ? "refunded" : "succeeded",
        kind: booking.status === "cancelled" ? "refund" : "payment",
        createdAt: booking.createdAt,
      };
    });
  transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  transactions.push({
    id: "txn-giftcard-1",
    customerId: DEMO_TRAVELER_ID,
    label: L("Gift card — Honeymoon fund", "کارت هدیه — صندوق ماه‌عسل"),
    reference: "KRN-GIFT-4207",
    amountCents: 50_000,
    currency: "USD",
    method: "card",
    status: "succeeded",
    kind: "gift-card",
    createdAt: daysAgoISO(35),
  });

  const rewardEntries: RewardEntry[] = [
    {
      id: "rew-1",
      customerId: DEMO_TRAVELER_ID,
      points: 1200,
      reason: L("Kyoto autumn lanterns — completed trip", "کیوتو فانوس‌های پاییز — سفر تکمیل‌شده"),
      kind: "earn",
      createdAt: daysAgoISO(300),
    },
    {
      id: "rew-2",
      customerId: DEMO_TRAVELER_ID,
      points: 640,
      reason: L("Booking a Signature tour", "رزرو یک تور ویژه"),
      kind: "earn",
      createdAt: daysAgoISO(140),
    },
    {
      id: "rew-3",
      customerId: DEMO_TRAVELER_ID,
      points: 500,
      reason: L("Friend booked with your referral link", "رزرو دوست با لینک معرفی شما"),
      kind: "earn",
      createdAt: daysAgoISO(45),
    },
  ];

  const referral: Referral = {
    code: "SARA-KARVAN",
    friends: [
      {
        id: "ref-1",
        name: "Neda Rezaei",
        status: "booked",
        rewardPoints: 500,
        invitedAt: daysAgoISO(52),
      },
      {
        id: "ref-2",
        name: "Kaveh Moradi",
        status: "signed-up",
        rewardPoints: 100,
        invitedAt: daysAgoISO(21),
      },
      {
        id: "ref-3",
        name: "Laleh Karimi",
        status: "invited",
        rewardPoints: 0,
        invitedAt: daysAgoISO(6),
      },
    ],
  };

  const documents: AccountDocument[] = [
    {
      id: "doc-1",
      customerId: DEMO_TRAVELER_ID,
      travelerId: "trav-sara",
      kind: "passport",
      title: "Sara — passport scan",
      fileName: "sara-passport.pdf",
      expiresAt: isoDate(addDays(today(), 420)),
      uploadedAt: daysAgoISO(25),
      offlineReady: true,
    },
    {
      id: "doc-2",
      customerId: DEMO_TRAVELER_ID,
      travelerId: "trav-omid",
      kind: "passport",
      title: "Omid — passport scan",
      fileName: "omid-passport.pdf",
      expiresAt: isoDate(addDays(today(), 150)),
      uploadedAt: daysAgoISO(25),
      offlineReady: true,
    },
    {
      id: "doc-3",
      customerId: DEMO_TRAVELER_ID,
      travelerId: "trav-sara",
      kind: "visa",
      title: "Japan visa application",
      fileName: "japan-visa-receipt.pdf",
      expiresAt: isoDate(addDays(today(), 300)),
      uploadedAt: daysAgoISO(10),
      offlineReady: false,
    },
    {
      id: "doc-4",
      customerId: DEMO_TRAVELER_ID,
      travelerId: null,
      kind: "insurance",
      title: "Travel insurance policy",
      fileName: "karvan-insurance.pdf",
      expiresAt: isoDate(addDays(today(), 420)),
      uploadedAt: daysAgoISO(4),
      offlineReady: true,
    },
    {
      id: "doc-5",
      customerId: DEMO_TRAVELER_ID,
      travelerId: null,
      kind: "vaccination",
      title: "Vaccination record",
      fileName: "vaccinations.pdf",
      expiresAt: null,
      uploadedAt: daysAgoISO(60),
      offlineReady: false,
    },
  ];

  const upcomingBooking = saraBookings.find((booking) => booking.ref === "KRN-8H4T2Q");
  const upcomingTour = upcomingBooking
    ? tours.find((tour) => tour.id === upcomingBooking.tourId)
    : undefined;
  const upcomingDeparture = upcomingBooking
    ? departures.find((departure) => departure.id === upcomingBooking.departureId)
    : undefined;
  const upcomingLabel = upcomingTour
    ? `${upcomingTour.title.en}${upcomingDeparture ? ` · ${upcomingDeparture.startDate}` : ""}`
    : "Kyoto trip";

  const threads: MessageThread[] = [
    {
      id: "thr-1",
      customerId: DEMO_TRAVELER_ID,
      slug: "trip-kyoto-2027",
      subject: `Coordinator — ${upcomingLabel}`,
      bookingId: upcomingBooking?.id ?? null,
      coordinatorName: "Mahsa Rahimi",
      status: "open",
      unread: true,
      satisfactionRating: null,
      messages: [
        {
          id: "msg-1",
          author: "coordinator",
          body: "Salam Sara! Your seats are confirmed and the ryokan upgrade is noted. I will send the final day-by-day plan this week.",
          attachments: [{ id: "att-1", name: "kyoto-draft-itinerary.pdf", sizeKb: 248 }],
          createdAt: daysAgoISO(2),
        },
        {
          id: "msg-2",
          author: "customer",
          body: "Thank you Mahsa. Could we add a vegetarian dinner on day three?",
          attachments: [],
          createdAt: daysAgoISO(1),
        },
        {
          id: "msg-3",
          author: "coordinator",
          body: "Of course — I have passed the request to the restaurant and will confirm tomorrow.",
          attachments: [],
          createdAt: daysAgoISO(1),
        },
      ],
      createdAt: daysAgoISO(3),
      updatedAt: daysAgoISO(1),
    },
    {
      id: "thr-2",
      customerId: DEMO_TRAVELER_ID,
      slug: "visa-question",
      subject: "Visa support letter for Japan",
      bookingId: upcomingBooking?.id ?? null,
      coordinatorName: "Nima Rad",
      status: "open",
      unread: false,
      satisfactionRating: null,
      messages: [
        {
          id: "msg-4",
          author: "customer",
          body: "Hi — does the embassy need the original letter or is the PDF enough?",
          attachments: [],
          createdAt: daysAgoISO(6),
        },
        {
          id: "msg-5",
          author: "coordinator",
          body: "The PDF is accepted for the online application; carry a printed copy to the interview.",
          attachments: [{ id: "att-2", name: "visa-support-letter.pdf", sizeKb: 96 }],
          createdAt: daysAgoISO(5),
        },
      ],
      createdAt: daysAgoISO(7),
      updatedAt: daysAgoISO(5),
    },
    {
      id: "thr-3",
      customerId: DEMO_TRAVELER_ID,
      slug: "invoice-request",
      subject: "Invoice for the deposit",
      bookingId: upcomingBooking?.id ?? null,
      coordinatorName: "Nima Rad",
      status: "resolved",
      unread: false,
      satisfactionRating: 5,
      messages: [
        {
          id: "msg-6",
          author: "customer",
          body: "Could you send a VAT invoice for the deposit paid in March?",
          attachments: [],
          createdAt: daysAgoISO(18),
        },
        {
          id: "msg-7",
          author: "coordinator",
          body: "Sent to your email and added to your Documents tab. Let us know if you need anything else.",
          attachments: [{ id: "att-3", name: "invoice-deposit.pdf", sizeKb: 84 }],
          createdAt: daysAgoISO(17),
        },
      ],
      createdAt: daysAgoISO(19),
      updatedAt: daysAgoISO(17),
    },
  ];

  const notificationPrefs: NotificationPreference = {
    customerId: DEMO_TRAVELER_ID,
    matrix: {
      booking: { email: true, sms: true, whatsapp: true, push: true },
      payment: { email: true, sms: false, whatsapp: true, push: true },
      deal: { email: true, sms: false, whatsapp: false, push: false },
      tips: { email: true, sms: false, whatsapp: false, push: false },
      newsletter: { email: false, sms: false, whatsapp: false, push: false },
      security: { email: true, sms: true, whatsapp: false, push: true },
    },
    quietHoursEnabled: true,
    quietStart: "22:00",
    quietEnd: "08:00",
  };

  const profile: AccountProfile = {
    customerId: DEMO_TRAVELER_ID,
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email,
    phone: customer.phone,
    country: customer.country,
    airport: "IKA",
    bio: "Slow traveller. Loves lantern-lit streets, saffron rice and a window seat.",
    avatar: null,
  };

  const preferences: AccountPreferences = {
    customerId: DEMO_TRAVELER_ID,
    language: "en",
    currency: "USD",
    calendar: "gregory",
    units: "metric",
    interests: ["culture", "food", "photography"],
    dietary: "vegetarian",
    seat: "window",
    room: "double",
    marketing: customer.marketingOptIn,
  };

  const security: AccountSecurity = {
    customerId: DEMO_TRAVELER_ID,
    twoFactorEnabled: false,
    sessions: [
      {
        id: "sess-1",
        device: "Chrome on Windows",
        location: "Tehran, IR",
        lastActiveAt: daysAgoISO(0),
        current: true,
      },
      {
        id: "sess-2",
        device: "Safari on iPhone",
        location: "Tehran, IR",
        lastActiveAt: daysAgoISO(4),
        current: false,
      },
    ],
    loginHistory: [
      {
        id: "log-1",
        device: "Chrome on Windows",
        location: "Tehran, IR",
        at: daysAgoISO(0),
        success: true,
      },
      {
        id: "log-2",
        device: "Safari on iPhone",
        location: "Tehran, IR",
        at: daysAgoISO(4),
        success: true,
      },
      {
        id: "log-3",
        device: "Unknown browser",
        location: "Dubai, AE",
        at: daysAgoISO(12),
        success: false,
      },
    ],
  };

  return {
    wishlistCollections,
    wishlistItems,
    cards,
    transactions,
    rewardEntries,
    referral,
    documents,
    threads,
    notificationPrefs,
    profile,
    preferences,
    security,
  };
}

