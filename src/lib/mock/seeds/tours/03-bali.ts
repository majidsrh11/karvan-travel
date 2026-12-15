import type { TourSeed } from "../tour-seed-types";

/** Flagship 3 — Bali: rice terraces and reef. */
export const BALI: TourSeed = {
  id: "tour-bali-rice-reef-temples",
  slug: "bali-rice-reef-temples",
  title: ["Bali: Rice Terraces, Reef & Temples", "بالی: شالیزار، صخرهٔ مرجانی و معبد"],
  summary: [
    "Seven days from Ubud's terraces down to the north coast, with two days of reef and a sunrise on Mount Batur.",
    "هفت روز از شالیزارهای اوبود تا ساحل شمالی، با دو روز صخرهٔ مرجانی و طلوعی بر کوه باتور.",
  ],
  destinationId: "bali",
  destinationIds: ["bali"],
  style: "adventure",
  groupType: "small-group",
  activityLevel: 3,
  languages: ["en", "fa"],
  startCity: ["Ubud", "اوبود"],
  endCity: ["Amed", "آمد"],
  durationDays: 7,
  maxTravelersPerBooking: 10,
  signature: false,
  basePriceCents: 198000,
  discountPercent: 15,
  depositPercent: 20,
  highlights: [
    ["Sunrise on Mount Batur above the cloud line", "طلوع بر کوه باتور بالای خط ابر"],
    ["Tegallalang terraces before the tour vans arrive", "شالیزارهای تگالالانگ پیش از رسیدن ون‌های توریستی"],
    ["A day of snorkelling on the Amed reef", "یک روز شنا با ماسک روی صخرهٔ مرجانی آمد"],
    ["Offering-making with a family in Ubud", "ساخت هدیهٔ نیایشی همراه یک خانواده در اوبود"],
  ],
  inclusions: [
    ["Six nights in guesthouses and one beach bungalow", "شش شب در مهمان‌خانه و یک بانگالوی ساحلی"],
    ["Daily breakfast and three dinners", "صبحانهٔ روزانه و سه شام"],
    ["Private minibus and a local guide throughout", "مینی‌بوس خصوصی و راهنمای محلی در تمام مسیر"],
    ["Snorkelling gear and boat for the reef day", "تجهیزات شنا و قایق برای روز صخرهٔ مرجانی"],
  ],
  exclusions: [
    ["International flights to Denpasar", "پروازهای بین‌المللی به دنپاسار"],
    ["Travel insurance", "بیمهٔ سفر"],
    ["Visa on arrival fee", "هزینهٔ روادید در بدو ورود"],
  ],
  designerNote: [
    "We start the Batur climb at 3:30am, not 2am. You still get the sunrise and you still get to eat lunch awake.",
    "صعود باتور را ساعت ۳:۳۰ شروع می‌کنیم، نه ۲. طلوع را می‌بینید و ناهار را هم بیدار می‌خورید.",
  ],
  designerId: "staff-daniel",
  badges: ["new"],
  days: [
    {
      title: ["Arrival in Ubud", "ورود به اوبود"],
      description: [
        "Transfer from Denpasar, settle in, and an evening walk through the rice fields behind the guesthouse.",
        "انتقال از دنپاسار، اسکان و پیاده‌روی عصرگاهی در شالیزارهای پشت مهمان‌خانه.",
      ],
      stops: [{ name: ["Ubud", "اوبود"], lat: -8.5069, lng: 115.2625 }],
      meals: ["dinner"],
      image: "bali-ubud",
    },
    {
      title: ["Terraces and the water temple", "شالیزارها و معبد آب"],
      description: [
        "Tegallalang at seven, then Tirta Empul for the purification ritual with a local family.",
        "تگالالانگ ساعت هفت، سپس تیرتا امپول برای آیین تطهیر همراه یک خانوادهٔ محلی.",
      ],
      stops: [
        { name: ["Tegallalang", "تگالالانگ"], lat: -8.4312, lng: 115.2793 },
        { name: ["Tirta Empul", "تیرتا امپول"], lat: -8.4156, lng: 115.3153 },
      ],
      meals: ["breakfast", "lunch"],
      image: "bali-terraces",
    },
    {
      title: ["Mount Batur sunrise", "طلوع کوه باتور"],
      description: [
        "A 3:30am start, two hours up, sunrise above the clouds, then a hot spring and a long nap.",
        "شروع ساعت ۳:۳۰، دو ساعت صعود، طلوع بالای ابرها، سپس چشمهٔ آب گرم و یک چرت طولانی.",
      ],
      stops: [{ name: ["Mount Batur", "کوه باتور"], lat: -8.2422, lng: 115.375 }],
      meals: ["breakfast"],
      image: "bali-batur",
    },
    {
      title: ["East to Amed", "به شرق، آمد"],
      description: [
        "Drive the coast road through Sidemen, stopping at a salt farm, arriving in Amed for sunset.",
        "رانندگی در جادهٔ ساحلی از سیدمن، توقف در یک مزرعهٔ نمک و رسیدن به آمد برای غروب.",
      ],
      stops: [
        { name: ["Sidemen", "سیدمن"], lat: -8.4433, lng: 115.4411 },
        { name: ["Amed", "آمد"], lat: -8.3389, lng: 115.6561 },
      ],
      meals: ["breakfast", "dinner"],
      image: "bali-amed",
    },
    {
      title: ["The reef", "صخرهٔ مرجانی"],
      description: [
        "A morning boat out to the Japanese shipwreck, snorkelling, and an afternoon doing nothing at all.",
        "قایق صبحگاهی تا لاشهٔ کشتی ژاپنی، شنا با ماسک و بعدازظهری بدون هیچ کاری.",
      ],
      stops: [{ name: ["Amed Reef", "صخرهٔ آمد"], lat: -8.3361, lng: 115.6612 }],
      meals: ["breakfast", "lunch"],
      image: "bali-reef",
    },
    {
      title: ["Lempuyang and the valley", "لمپویانگ و دره"],
      description: [
        "The gates of Lempuyang at opening, then the Tirtagangga water palace in the afternoon.",
        "دروازه‌های لمپویانگ هنگام باز شدن، سپس کاخ آب تیرتاگانگا در بعدازظهر.",
      ],
      stops: [
        { name: ["Lempuyang Temple", "معبد لمپویانگ"], lat: -8.3922, lng: 115.6314 },
        { name: ["Tirtagangga", "تیرتاگانگا"], lat: -8.4136, lng: 115.5869 },
      ],
      meals: ["breakfast", "dinner"],
      image: "bali-lempuyang",
    },
    {
      title: ["Departure", "خروج"],
      description: ["Transfer to Denpasar airport, or stay on and we will arrange the extra nights.", "انتقال به فرودگاه دنپاسار، یا ماندن و ترتیب شب‌های اضافه."],
      stops: [{ name: ["Denpasar Airport", "فرودگاه دنپاسار"], lat: -8.7482, lng: 115.1672 }],
      meals: ["breakfast"],
      image: "bali-airport",
    },
  ],
};
