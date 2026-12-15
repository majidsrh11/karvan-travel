import { faker } from "@faker-js/faker";
import type { Coupon, Faq, GiftCard, HelpArticle, JournalPost, Lead, Notification, SupportThread } from "@/lib/schemas";
import { SEED, imageSlotsForDestination } from "./build-catalog";
import { DEMO_ADMIN_ID, DEMO_TRAVELER_ID } from "./build-people";
import { daysAgoISO } from "./dates";

const L = (en: string, fa: string) => ({ en, fa });
const inMonths = (months: number) =>
  new Date(Date.now() + months * 30 * 86_400_000).toISOString();

export function buildCoupons(): Coupon[] {
  return [
    {
      id: "cpn-karvan10",
      code: "KARVAN10",
      kind: "percent",
      value: 10,
      minSpendCents: 100_000,
      maxRedemptions: 500,
      redemptions: 118,
      startsAt: daysAgoISO(30),
      endsAt: inMonths(3),
      firstBookingOnly: false,
      featured: true,
      active: true,
      description: L("10% off any tour over $1,000", "۱۰٪ تخفیف هر تور بالای ۱٬۰۰۰ دلار"),
    },
    {
      id: "cpn-safar20",
      code: "SAFAR20",
      kind: "percent",
      value: 20,
      minSpendCents: 250_000,
      maxRedemptions: 100,
      redemptions: 41,
      startsAt: daysAgoISO(10),
      endsAt: inMonths(2),
      firstBookingOnly: true,
      featured: true,
      active: true,
      description: L("20% off your first Signature tour", "۲۰٪ تخفیف اولین تور ویژه"),
    },
    {
      id: "cpn-early27",
      code: "EARLY27",
      kind: "fixed",
      value: 20_000,
      minSpendCents: 200_000,
      maxRedemptions: 200,
      redemptions: 57,
      startsAt: daysAgoISO(60),
      endsAt: inMonths(6),
      firstBookingOnly: false,
      featured: false,
      active: true,
      description: L(
        "$200 off 2027 departures booked before spring",
        "۲۰۰ دلار تخفیف سفرهای ۲۰۲۷ تا پیش از بهار",
      ),
    },
  ];
}

export function buildGiftCards(): GiftCard[] {
  return Array.from({ length: 12 }, (_, index) => ({
    id: `gift-${index + 1}`,
    code: `KRN-GIFT-${4200 + index}`,
    initialCents: (index % 3) * 50_000 + 50_000,
    balanceCents: (index % 3) * 25_000 + 50_000,
    design: ["desert", "silk", "tile", "saffron"][index % 4],
    recipientName: ["Sara Ahmadi", "Nima Rad", "Lena Fischer", "Tom Bell"][index % 4],
    senderName: "Karvan Journeys",
    status: index % 7 === 0 ? "redeemed" : "active",
    createdAt: daysAgoISO(index * 9 + 3),
  }));
}

export function buildLeads(): Lead[] {
  faker.seed(SEED + 4);
  return Array.from({ length: 60 }, (_, index) => ({
    id: `lead-${1000 + index}`,
    name: faker.person.fullName(),
    email: faker.internet.email().toLowerCase(),
    destination: ["Kyoto", "Persia", "Bali", "Patagonia", "Iceland"][index % 5],
    travelers: faker.number.int({ min: 2, max: 8 }),
    budgetCents: faker.number.int({ min: 200_000, max: 1_200_000 }),
    stage: ["new", "contacted", "proposal-sent", "negotiation", "won", "lost"][
      index % 6
    ] as Lead["stage"],
    valueCents: faker.number.int({ min: 250_000, max: 1_500_000 }),
    ownerId: index % 2 === 0 ? DEMO_ADMIN_ID : "staff-mahsa",
    createdAt: daysAgoISO(faker.number.int({ min: 1, max: 120 })),
    updatedAt: daysAgoISO(faker.number.int({ min: 0, max: 20 })),
  }));
}

export function buildSupport(): SupportThread[] {
  faker.seed(SEED + 6);
  return Array.from({ length: 40 }, (_, index) => ({
    id: `thread-${index + 1}`,
    ref: `SUP-${2041 + index}`,
    subject: [
      "Question about the Kyoto departure",
      "Passport expires before the trip",
      "Can I add a night before the tour?",
      "Invoice for my deposit",
    ][index % 4],
    customerId: index % 3 === 0 ? DEMO_TRAVELER_ID : `cus-${(index % 149) + 1}`,
    bookingId: null,
    status: ["open", "pending", "resolved"][index % 3] as SupportThread["status"],
    priority: ["low", "normal", "high", "urgent"][index % 4] as SupportThread["priority"],
    assigneeId: index % 2 === 0 ? "staff-nima" : null,
    messages: [
      {
        id: `msg-${index}-1`,
        author: "customer" as const,
        body: "Hello — a quick question about the itinerary for day three.",
        createdAt: daysAgoISO(index + 1),
      },
      {
        id: `msg-${index}-2`,
        author: "agent" as const,
        body: "Happy to help. Day three is the Arashiyama day; we can swap the boat for the railway if you prefer.",
        createdAt: daysAgoISO(index),
      },
    ],
    createdAt: daysAgoISO(index + 2),
  }));
}

export function buildContent() {
  const journal: JournalPost[] = Array.from({ length: 18 }, (_, index) => {
    const dest = ["kyoto", "isfahan", "bali", "iceland", "marrakech"][index % 5];
    return {
      id: `post-${index + 1}`,
      slug:
        [
          "how-to-pack-for-a-desert-crossing",
          "what-to-eat-in-isfahan",
          "kyoto-before-the-crowds",
          "the-quiet-side-of-bali",
          "why-we-go-to-iceland-in-february",
        ][index % 5] + (index > 4 ? `-${index}` : ""),
      title: L(
        [
          "How to pack for a desert crossing",
          "What to eat in Isfahan",
          "Kyoto before the crowds",
          "The quiet side of Bali",
          "Why we go to Iceland in February",
        ][index % 5],
        [
          "چگونه برای عبور از کویر بار ببندیم",
          "در اصفهان چه بخوریم",
          "کیوتو پیش از ازدحام",
          "سوی آرام بالی",
          "چرا در بهمن به ایسلند می‌رویم",
        ][index % 5],
      ),
      excerpt: L(
        "A practical guide from the people who actually run the route.",
        "راهنمایی عملی از کسانی که خودشان این مسیر را می‌رانند.",
      ),
      category: ["Guides", "Food", "Culture", "Nature", "Stories"][index % 5],
      authorId: index % 2 === 0 ? "staff-mahsa" : DEMO_ADMIN_ID,
      readMinutes: 4 + (index % 9),
      coverImage: imageSlotsForDestination(dest)[1],
      publishedAt: daysAgoISO(index * 11 + 2),
      featured: index < 3,
    };
  });

  const help: HelpArticle[] = Array.from({ length: 30 }, (_, index) => ({
    id: `help-${index + 1}`,
    slug:
      [
        "how-to-change-my-dates",
        "passport-validity",
        "deposit-and-balance",
        "cancellation-tiers",
        "visa-support-letter",
      ][index % 5] + (index > 4 ? `-${index}` : ""),
    category: ["booking", "travel-documents", "payments", "cancellation", "visas"][index % 5],
    title: L(
      [
        "How to change my dates",
        "Passport validity rules",
        "Deposit and balance",
        "Our cancellation tiers",
        "Requesting a visa support letter",
      ][index % 5],
      [
        "چگونه تاریخ‌ها را تغییر دهم",
        "قواعد اعتبار گذرنامه",
        "پیش‌پرداخت و مانده",
        "سطوح لغو رزرو",
        "درخواست نامهٔ پشتیبانی ویزا",
      ][index % 5],
    ),
    body: L(
      "Contact your travel designer at least 45 days before departure and we will confirm availability and any fare difference.",
      "حداقل ۴۵ روز پیش از حرکت با طراح سفر خود تماس بگیرید تا موجودی و اختلاف نرخ را تأیید کنیم.",
    ),
    updatedAt: daysAgoISO(index * 6 + 4),
    helpful: 10 + index * 3,
    notHelpful: index % 5,
  }));

  const faqs: Faq[] = Array.from({ length: 12 }, (_, index) => ({
    id: `faq-${index + 1}`,
    category: ["before-you-book", "on-the-trip", "payments"][index % 3],
    question: L(
      [
        "Is the deposit refundable?",
        "Are flights included?",
        "Can I pay in instalments?",
        "Do you cater for dietary needs?",
      ][index % 4],
      [
        "آیا پیش‌پرداخت بازگشت‌پذیر است؟",
        "آیا پروازها شامل است؟",
        "آیا می‌توانم قسطی پرداخت کنم؟",
        "آیا نیازهای غذایی را در نظر می‌گیرید؟",
      ][index % 4],
    ),
    answer: L(
      "Yes — the deposit is refundable up to 60 days before departure under our standard terms.",
      "بله — پیش‌پرداخت تا ۶۰ روز پیش از حرکت طبق شرایط استاندارد ما بازگردانده می‌شود.",
    ),
    order: index,
  }));

  return { journal, help, faqs };
}

/** Journal posts, help articles and FAQs in one call. */
export function buildCommerce() {
  return buildContent();
}

export function buildNotifications(): Notification[] {
  return Array.from({ length: 20 }, (_, index) => ({
    id: `note-${index + 1}`,
    customerId: DEMO_TRAVELER_ID,
    kind: ["booking", "payment", "deal", "system"][index % 4] as Notification["kind"],
    title: L(
      [
        "Your Kyoto trip is 23 days away",
        "Balance payment due in 14 days",
        "A tour on your wishlist dropped 12%",
        "Your e-tickets are ready",
      ][index % 4],
      [
        "سفر کیوتوی شما ۲۳ روز دیگر است",
        "مانده پرداخت تا ۱۴ روز دیگر",
        "تور موجود در علاقه‌مندی‌های شما ۱۲٪ ارزان شد",
        "بلیت‌های الکترونیکی شما آماده است",
      ][index % 4],
    ),
    read: index > 6,
    createdAt: daysAgoISO(index),
  }));
}
