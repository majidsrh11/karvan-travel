/**
 * The add-ons the extras step offers (brief §8.15 step 2): insurance tiers,
 * transfers, room upgrades, extra nights and guided activities, each with a
 * photo slot and a per-person price.
 *
 * Seeded here rather than read from `api.extras.list()` because the checkout is
 * a client flow that must render its prices without a round trip; the option ids
 * are the same shape the `Extra` schema uses, so `extraIds` on the booking lines
 * up with the database when Phase 6 reads it back.
 */
export interface ExtraOption {
  id: string;
  category: "insurance" | "transfer" | "activity" | "upgrade" | "night";
  priceCents: number;
  image: string;
  nameEn: string;
  nameFa: string;
  descriptionEn: string;
  descriptionFa: string;
}

export const EXTRA_OPTIONS: ExtraOption[] = [
  {
    id: "extra-insurance-basic",
    category: "insurance",
    priceCents: 4_500,
    image: "extra-insurance-basic",
    nameEn: "Essential cover",
    nameFa: "پوشش پایه",
    descriptionEn: "Medical to $100,000, baggage, 24/7 line.",
    descriptionFa: "درمان تا ۱۰۰٬۰۰۰ دلار، بار، خط شبانه‌روزی.",
  },
  {
    id: "extra-insurance-plus",
    category: "insurance",
    priceCents: 8_900,
    image: "extra-insurance-plus",
    nameEn: "Cover Plus",
    nameFa: "پوشش پلاس",
    descriptionEn: "Medical to $500,000, cancellation, adventure sports.",
    descriptionFa: "درمان تا ۵۰۰٬۰۰۰ دلار، لغو سفر، ورزش‌های ماجراجویانه.",
  },
  {
    id: "extra-insurance-elite",
    category: "insurance",
    priceCents: 14_000,
    image: "extra-insurance-elite",
    nameEn: "Elite cover",
    nameFa: "پوشش الیت",
    descriptionEn: "Medical to $2m, any-reason cancellation, gadgets.",
    descriptionFa: "درمان تا ۲ میلیون دلار، لغو به هر دلیل، لوازم الکترونیکی.",
  },
  {
    id: "extra-transfer-arrival",
    category: "transfer",
    priceCents: 6_000,
    image: "extra-transfer-arrival",
    nameEn: "Airport transfer, arrival",
    nameFa: "ترانسفر فرودگاه، ورود",
    descriptionEn: "Private car, meet-and-greet at the gate.",
    descriptionFa: "خودروی خصوصی، استقبال در گیت.",
  },
  {
    id: "extra-upgrade-suite",
    category: "upgrade",
    priceCents: 32_000,
    image: "extra-upgrade-suite",
    nameEn: "Suite upgrade",
    nameFa: "ارتقا به سوئیت",
    descriptionEn: "Where available, confirmed 48h before.",
    descriptionFa: "در صورت موجود بودن، ۴۸ ساعت قبل تأیید می‌شود.",
  },
  {
    id: "extra-night-pre",
    category: "night",
    priceCents: 11_000,
    image: "extra-night-pre",
    nameEn: "Extra night before",
    nameFa: "شب اضافه پیش از سفر",
    descriptionEn: "Arrive rested; breakfast included.",
    descriptionFa: "سرحال برسید؛ صبحانه شامل.",
  },
  {
    id: "extra-activity-cooking",
    category: "activity",
    priceCents: 7_500,
    image: "extra-activity-cooking",
    nameEn: "Cooking evening",
    nameFa: "شب آشپزی",
    descriptionEn: "Three hours with a local cook, dinner included.",
    descriptionFa: "سه ساعت با آشپز محلی، شام شامل.",
  },
];

export const extrasById = new Map(EXTRA_OPTIONS.map((extra) => [extra.id, extra]));

/** The insurance tiers, in the order the comparison cards should show them. */
export const INSURANCE_TIERS = EXTRA_OPTIONS.filter((extra) => extra.category === "insurance");
