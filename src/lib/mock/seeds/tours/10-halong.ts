import type { TourSeed } from "../tour-seed-types";

/** Flagship 10 — Ha Long Bay by junk. */
export const HALONG: TourSeed = {
  id: "tour-halong-bay-junk",
  slug: "halong-bay-junk",
  title: ["Ha Long Bay by Junk", "خلیج هالونگ با قایق بادبانی"],
  summary: [
    "Four days between Hanoi's old quarter and two nights on a wooden junk among the limestone islands.",
    "چهار روز میان محلهٔ قدیم هانوی و دو شب روی یک قایق بادبانی چوبی میان جزیره‌های آهکی.",
  ],
  destinationId: "ha-long-bay",
  destinationIds: ["ha-long-bay"],
  style: "adventure",
  groupType: "small-group",
  activityLevel: 2,
  languages: ["en", "fa"],
  startCity: ["Hanoi", "هانوی"],
  endCity: ["Hanoi", "هانوی"],
  durationDays: 4,
  maxTravelersPerBooking: 12,
  signature: false,
  basePriceCents: 96000,
  discountPercent: 0,
  depositPercent: 20,
  highlights: [
    ["Two nights on the water, not one", "دو شب روی آب، نه یک شب"],
    ["Kayaking through a limestone cave at low tide", "قایق‌رانی در یک غار آهکی در جزر"],
    ["Hanoi's old quarter at six, when it is only locals", "محلهٔ قدیم هانوی ساعت شش، وقتی فقط اهالی هستند"],
    ["A cooking class on the boat's deck", "کلاس آشپزی روی عرشهٔ قایق"],
  ],
  inclusions: [
    ["Three nights: two on the junk, one in Hanoi", "سه شب: دو شب روی قایق و یک شب در هانوی"],
    ["All meals on the boat", "تمام وعده‌ها روی قایق"],
    ["Kayaks and cave entry fees", "کایاک‌ها و هزینهٔ ورود به غار"],
    ["Transfers from Hanoi", "انتقال از هانوی"],
  ],
  exclusions: [
    ["Flights to Hanoi", "پرواز به هانوی"],
    ["Vietnam visa fee", "هزینهٔ روادید ویتنام"],
    ["Drinks on board", "نوشیدنی روی قایق"],
  ],
  designerNote: [
    "Two nights matters. One-night junks see the bay for four hours in the middle of the day, when every other boat is there too.",
    "دو شب مهم است. قایق‌های یک‌شبه چهار ساعت در میانهٔ روز خلیج را می‌بینند، همان وقت که همهٔ قایق‌های دیگر هم آنجا هستند.",
  ],
  designerId: "staff-daniel",
  badges: [],
  days: [
    {
      title: ["Hanoi", "هانوی"],
      description: [
        "Arrive, walk the old quarter at dusk, eat bun cha on a plastic stool.",
        "ورود، قدم زدن در محلهٔ قدیم در گرگ‌ومیش و خوردن بون‌چا روی چهارپایهٔ پلاستیکی.",
      ],
      stops: [{ name: ["Hanoi Old Quarter", "محلهٔ قدیم هانوی"], lat: 21.0342, lng: 105.8503 }],
      meals: ["dinner"],
      image: "hanoi-old-quarter",
    },
    {
      title: ["Onto the bay", "به خلیج"],
      description: [
        "Drive to Ha Long, board at noon, kayak in the afternoon, dinner on deck.",
        "رانندگی به هالونگ، سوار شدن در ظهر، کایاک در بعدازظهر و شام روی عرشه.",
      ],
      stops: [{ name: ["Ha Long Bay", "خلیج هالونگ"], lat: 20.9101, lng: 107.1839 }],
      meals: ["breakfast", "lunch", "dinner"],
      image: "halong-junk",
    },
    {
      title: ["The quiet end of the bay", "انتهای آرام خلیج"],
      description: [
        "Away from the day boats, a cave at low tide, a cooking class on deck.",
        "دور از قایق‌های روزانه، غاری در جزر و کلاس آشپزی روی عرشه.",
      ],
      stops: [{ name: ["Lan Ha Bay", "خلیج لان‌ها"], lat: 20.7167, lng: 107.05 }],
      meals: ["breakfast", "lunch", "dinner"],
      image: "halong-cave",
    },
    {
      title: ["Back to Hanoi", "بازگشت به هانوی"],
      description: [
        "Morning swim, disembark, drive back for evening flights.",
        "شنای صبحگاهی، پیاده شدن و رانندگی بازگشت برای پروازهای شب.",
      ],
      stops: [{ name: ["Hanoi", "هانوی"], lat: 21.0285, lng: 105.8542 }],
      meals: ["breakfast"],
      image: "hanoi-airport",
    },
  ],
};
