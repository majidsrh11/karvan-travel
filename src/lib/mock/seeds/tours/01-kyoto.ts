import type { TourSeed } from "../tour-seed-types";

/** Flagship 1 — Kyoto in autumn. */
export const KYOTO: TourSeed = {
  id: "tour-kyoto-autumn-lanterns",
  slug: "kyoto-autumn-lanterns",
  title: ["Kyoto in Autumn: Lanterns & Maple", "کیوتو در پاییز: فانوس‌ها و افرا"],
  summary: [
    "Eight days through Kyoto's eastern hills when the maples turn, timed so you reach Kinkaku-ji before the buses.",
    "هشت روز در تپه‌های شرقی کیوتو، درست وقتی افراها سرخ می‌شوند؛ طوری که پیش از اتوبوس‌ها به کینکاکو-جی برسید.",
  ],
  destinationId: "kyoto",
  destinationIds: ["kyoto", "tokyo"],
  style: "cultural",
  groupType: "small-group",
  activityLevel: 2,
  languages: ["en", "fa"],
  startCity: ["Kyoto", "کیوتو"],
  endCity: ["Kyoto", "کیوتو"],
  durationDays: 8,
  maxTravelersPerBooking: 12,
  signature: true,
  basePriceCents: 428000,
  discountPercent: 10,
  depositPercent: 20,
  highlights: [
    ["Sunrise at Kinkaku-ji before the gates fill", "طلوع در کینکاکو-جی پیش از پر شدن درها"],
    ["Private tea ceremony in a Higashiyama machiya", "مراسم چای خصوصی در یک ماچیای هیگاشی‌یاما"],
    ["Night walk through the lantern-lit lanes of Pontocho", "پیاده‌روی شبانه در کوچه‌های فانوس‌روشن پونتوجو"],
    ["Fushimi Inari's torii at first light, without the crowd", "دروازه‌های فوشیمی ایناری در نخستین نور، بی‌ازدحام"],
  ],
  inclusions: [
    ["Seven nights in a ryokan and a machiya townhouse", "هفت شب در یک ریوکان و یک خانهٔ شهری ماچیا"],
    ["Daily breakfast and four dinners", "صبحانهٔ روزانه و چهار شام"],
    ["All local transport, including the Arashiyama railway", "تمام حمل‌ونقل محلی، از جمله راه‌آهن آراشی‌یاما"],
    ["English- and Persian-speaking tour leader", "راهنمای تور انگلیسی و فارسی‌زبان"],
  ],
  exclusions: [
    ["International flights", "پروازهای بین‌المللی"],
    ["Travel insurance", "بیمهٔ سفر"],
    ["Personal shopping and optional activities", "خرید شخصی و فعالیت‌های اختیاری"],
  ],
  designerNote: [
    "We move the Kyoto days to midweek on purpose: the temples are quieter and the tea houses have room for us.",
    "روزهای کیوتو را عمداً وسط هفته می‌گذاریم: معابد آرام‌ترند و قهوه‌خانه‌ها برای ما جا دارند.",
  ],
  designerId: "staff-daniel",
  badges: ["best-seller", "signature"],
  days: [
    {
      title: ["Arrival in Kyoto", "ورود به کیوتو"],
      description: [
        "Land at Kansai, take the Haruka express, settle into the machiya, then an orientation walk along the Kamo river.",
        "فرود در کانسای، انتقال با هاروکا، اسکان در ماچیا و پیاده‌روی آشنایی در کنار رود کامو.",
      ],
      stops: [
        { name: ["Kyoto Station", "ایستگاه کیوتو"], lat: 34.9858, lng: 135.7588 },
        { name: ["Kamo River", "رود کامو"], lat: 35.0116, lng: 135.7721 },
      ],
      meals: ["dinner"],
      image: "kyoto-street",
    },
    {
      title: ["Eastern hills at first light", "تپه‌های شرقی در نخستین نور"],
      description: [
        "Kinkaku-ji at seven, the Philosopher's Path to Nanzen-ji, ending with a private tea ceremony.",
        "کینکاکو-جی ساعت هفت، مسیر فیلسوف تا نانزن-جی و پایان با مراسم چای خصوصی.",
      ],
      stops: [
        { name: ["Kinkaku-ji", "کینکاکو-جی"], lat: 35.0394, lng: 135.7292 },
        { name: ["Nanzen-ji", "نانزن-جی"], lat: 35.0114, lng: 135.7944 },
      ],
      meals: ["breakfast", "lunch"],
      image: "kyoto-temple",
    },
    {
      title: ["Fushimi Inari and sake country", "فوشیمی ایناری و دیار ساکه"],
      description: [
        "The torii gates at six, then south to Fushimi's sake breweries for a tasting.",
        "دروازه‌های توری ساعت شش، سپس به جنوب به آبجوسازی‌های ساکهٔ فوشیمی برای چشیدن.",
      ],
      stops: [
        { name: ["Fushimi Inari", "فوشیمی ایناری"], lat: 34.9671, lng: 135.7727 },
        { name: ["Gekkeikan Okura Museum", "موزهٔ گکی‌کن اوکورا"], lat: 34.9297, lng: 135.7611 },
      ],
      meals: ["breakfast", "dinner"],
      image: "kyoto-torii",
    },
    {
      title: ["Arashiyama", "آراشی‌یاما"],
      description: [
        "Bamboo grove early, the Tenryu-ji garden, then the Hozu river boat and the Sagano railway back.",
        "بیشهٔ بامبو در صبح زود، باغ تنریو-جی، سپس قایق رود هوزو و بازگشت با راه‌آهن ساگانو.",
      ],
      stops: [
        { name: ["Bamboo Grove", "بیشهٔ بامبو"], lat: 35.017, lng: 135.6718 },
        { name: ["Tenryu-ji", "تنریو-جی"], lat: 35.0155, lng: 135.6738 },
      ],
      meals: ["breakfast", "lunch"],
      image: "kyoto-bamboo",
    },
    {
      title: ["Nara day trip", "سفر یک‌روزهٔ نارا"],
      description: [
        "Todai-ji's great Buddha and the deer park, back in Kyoto for dinner in Pontocho.",
        "بودای بزرگ تودای-جی و پارک گوزن‌ها، بازگشت به کیوتو برای شام در پونتوجو.",
      ],
      stops: [
        { name: ["Todai-ji", "تودای-جی"], lat: 34.689, lng: 135.8398 },
        { name: ["Nara Park", "پارک نارا"], lat: 34.6851, lng: 135.843 },
      ],
      meals: ["breakfast", "dinner"],
      image: "nara-deer",
    },
    {
      title: ["Tokyo by shinkansen", "توکیو با شینکانسن"],
      description: [
        "Meiji shrine at opening, the backstreets of Yanaka, dinner in Shimokitazawa.",
        "معبد میجی هنگام باز شدن، کوچه‌های یانا کا و شام در شیموکیتازاوا.",
      ],
      stops: [
        { name: ["Meiji Shrine", "معبد میجی"], lat: 35.6764, lng: 139.6993 },
        { name: ["Yanaka", "یانا کا"], lat: 35.7276, lng: 139.766 },
      ],
      meals: ["breakfast"],
      image: "tokyo-street",
    },
    {
      title: ["Free day in Kyoto", "روز آزاد در کیوتو"],
      description: [
        "A day with no plan. We book nothing and give you a short list of what we would do ourselves.",
        "روزی بی‌برنامه. چیزی رزرو نمی‌کنیم و فهرست کوتاهی می‌دهیم از کارهایی که خودمان می‌کردیم.",
      ],
      stops: [{ name: ["Gion", "گیون"], lat: 35.0037, lng: 135.7788 }],
      meals: ["breakfast"],
      image: "kyoto-gion",
    },
    {
      title: ["Departure", "خروج"],
      description: [
        "Slow breakfast in the machiya, then the Haruka back to Kansai.",
        "صبحانهٔ آرام در ماچیا، سپس هاروکا به کانسای.",
      ],
      stops: [{ name: ["Kyoto Station", "ایستگاه کیوتو"], lat: 34.9858, lng: 135.7588 }],
      meals: ["breakfast"],
      image: "kyoto-station",
    },
  ],
};
