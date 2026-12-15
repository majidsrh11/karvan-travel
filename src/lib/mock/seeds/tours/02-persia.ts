import type { TourSeed } from "../tour-seed-types";

/** Flagship 2 — Persia: Isfahan, Yazd, Shiraz. */
export const PERSIA: TourSeed = {
  id: "tour-persia-isfahan-yazd-shiraz",
  slug: "persia-isfahan-yazd-shiraz",
  title: ["Persia: Isfahan, Yazd & Shiraz", "ایران: اصفهان، یزد و شیراز"],
  summary: [
    "Ten days along the old caravan route — the squares of Isfahan, the windcatchers of Yazd and the gardens of Shiraz.",
    "ده روز در مسیر کاروان‌های قدیم — میدان‌های اصفهان، بادگیرهای یزد و باغ‌های شیراز.",
  ],
  destinationId: "isfahan",
  destinationIds: ["isfahan", "yazd", "shiraz"],
  style: "cultural",
  groupType: "small-group",
  activityLevel: 2,
  languages: ["en", "fa"],
  startCity: ["Isfahan", "اصفهان"],
  endCity: ["Shiraz", "شیراز"],
  durationDays: 10,
  maxTravelersPerBooking: 14,
  signature: true,
  basePriceCents: 289000,
  discountPercent: 0,
  depositPercent: 25,
  highlights: [
    ["Naqsh-e Jahan at sunset, when the fountains come on", "میدان نقش جهان در غروب، وقتی فواره‌ها روشن می‌شوند"],
    ["A morning in the mina-kari ateliers", "یک صبح در کارگاه‌های میناکاری"],
    ["Yazd's rooftops at dusk, windcatchers against the sky", "پشت‌بام‌های یزد در گرگ‌ومیش، بادگیرها روی آسمان"],
    ["Persepolis with an archaeologist", "تخت جمشید همراه با یک باستان‌شناس"],
  ],
  inclusions: [
    ["Nine nights in boutique hotels and a restored caravanserai", "نه شب در هتل‌های بوتیک و یک کاروانسرای مرمت‌شده"],
    ["Daily breakfast and six dinners", "صبحانهٔ روزانه و شش شام"],
    ["A private driver-guide throughout", "راننده-راهنمای خصوصی در تمام مسیر"],
    ["Entrance fees to all listed sites", "هزینهٔ ورود به تمام مکان‌های فهرست‌شده"],
  ],
  exclusions: [
    ["International flights to Tehran", "پروازهای بین‌المللی به تهران"],
    ["Iranian visa fee", "هزینهٔ روادید ایران"],
    ["Travel insurance", "بیمهٔ سفر"],
  ],
  designerNote: [
    "We stop for tea with a family in Yazd who have lived in the same house for four generations. It is the part people remember.",
    "در یزد برای چای به خانهٔ خانواده‌ای می‌رویم که چهار نسل در همان خانه زندگی کرده‌اند. همان بخشی است که مردم به یاد می‌آورند.",
  ],
  designerId: "staff-mahsa",
  badges: ["best-seller"],
  days: [
    {
      title: ["Isfahan — arrival", "اصفهان — ورود"],
      description: [
        "Arrive in Isfahan, settle into the Abbasi quarter, walk out at dusk into Naqsh-e Jahan square.",
        "ورود به اصفهان، اسکان در محلهٔ عباسی و پا بیرون گذاشتن در گرگ‌ومیش به میدان نقش جهان.",
      ],
      stops: [
        { name: ["Naqsh-e Jahan Square", "میدان نقش جهان"], lat: 32.6575, lng: 51.6775 },
        { name: ["Si-o-se-pol Bridge", "پل سی‌وسه‌پل"], lat: 32.6447, lng: 51.6678 },
      ],
      meals: ["dinner"],
      image: "isfahan-square",
    },
    {
      title: ["Isfahan — morning light", "اصفهان — نور صبح"],
      description: [
        "The Sheikh Lotfollah dome at eight, before the groups, then Ali Qapu and the bazaar.",
        "گنبد شیخ لطف‌الله ساعت هشت، پیش از گروه‌های توریستی، سپس عالی‌قاپو و بازار.",
      ],
      stops: [
        { name: ["Sheikh Lotfollah Mosque", "مسجد شیخ لطف‌الله"], lat: 32.6577, lng: 51.6783 },
        { name: ["Ali Qapu", "عالی‌قاپو"], lat: 32.6564, lng: 51.677 },
      ],
      meals: ["breakfast", "lunch"],
      image: "isfahan-mosque",
    },
    {
      title: ["Isfahan — the ateliers", "اصفهان — کارگاه‌ها"],
      description: [
        "Mina-kari, khatam and naghsh-bandi workshops run by makers we have worked with for years.",
        "کارگاه‌های میناکاری، خاتم و نقش‌بندی به دست هنرمندانی که سال‌ها با آن‌ها کار کرده‌ایم.",
      ],
      stops: [{ name: ["Vank Cathedral quarter", "محلهٔ کلیسای وانک"], lat: 32.6339, lng: 51.6567 }],
      meals: ["breakfast"],
      image: "isfahan-craft",
    },
    {
      title: ["Yazd", "یزد"],
      description: [
        "Drive east across the desert edge and arrive in Yazd for an evening on the rooftops.",
        "رانندگی به شرق در حاشیهٔ کویر و رسیدن به یزد برای شبی بر پشت‌بام.",
      ],
      stops: [
        { name: ["Jameh Mosque of Yazd", "مسجد جامع یزد"], lat: 31.8961, lng: 54.3673 },
        { name: ["Dowlat Abad Garden", "باغ دولت‌آباد"], lat: 31.9008, lng: 54.3517 },
      ],
      meals: ["breakfast", "dinner"],
      image: "yazd-rooftops",
    },
    {
      title: ["Yazd — the old city", "یزد — بافت قدیم"],
      description: [
        "Windcatchers, the water museum, and a walk through the labyrinth at the quietest hour.",
        "بادگیرها، موزهٔ آب و پیاده‌روی در هزارتوی بافت قدیم در آرام‌ترین ساعت.",
      ],
      stops: [{ name: ["Water Museum", "موزهٔ آب"], lat: 31.8957, lng: 54.3699 }],
      meals: ["breakfast", "lunch"],
      image: "yazd-old-city",
    },
    {
      title: ["Pasargadae to Shiraz", "پاسارگاد تا شیراز"],
      description: [
        "The 4,000-year-old cypress at Abarkuh, then Pasargadae and Cyrus's tomb before Shiraz.",
        "سرو چهارهزارسالهٔ ابرکوه، سپس پاسارگاد و آرامگاه کوروش پیش از رسیدن به شیراز.",
      ],
      stops: [
        { name: ["Abarkuh Cypress", "سرو ابرکوه"], lat: 31.1289, lng: 53.2822 },
        { name: ["Pasargadae", "پاسارگاد"], lat: 30.2, lng: 53.1792 },
      ],
      meals: ["breakfast", "dinner"],
      image: "pasargadae",
    },
    {
      title: ["Persepolis", "تخت جمشید"],
      description: [
        "A morning with an archaeologist at Persepolis and Naqsh-e Rostam, afternoon in the Eram garden.",
        "یک صبح با باستان‌شناس در تخت جمشید و نقش رستم، بعدازظهر در باغ ارم.",
      ],
      stops: [
        { name: ["Persepolis", "تخت جمشید"], lat: 29.9354, lng: 52.8916 },
        { name: ["Eram Garden", "باغ ارم"], lat: 29.6344, lng: 52.5267 },
      ],
      meals: ["breakfast", "lunch"],
      image: "persepolis",
    },
    {
      title: ["Shiraz — poetry and gardens", "شیراز — شعر و باغ"],
      description: [
        "Hafez's tomb in the early evening, the Nasir al-Mulk mosque at first light the next morning.",
        "آرامگاه حافظ در اوایل شب، مسجد نصیرالملک در نخستین نور صبح فردا.",
      ],
      stops: [
        { name: ["Hafez Tomb", "آرامگاه حافظ"], lat: 29.628, lng: 52.5586 },
        { name: ["Nasir al-Mulk Mosque", "مسجد نصیرالملک"], lat: 29.6105, lng: 52.5318 },
      ],
      meals: ["breakfast", "lunch"],
      image: "shiraz-mosque",
    },
    {
      title: ["Vakil bazaar and free afternoon", "بازار وکیل و بعدازظهر آزاد"],
      description: [
        "A morning in the Vakil bazaar, the afternoon free, a farewell dinner in a courtyard house.",
        "یک صبح در بازار وکیل، بعدازظهر آزاد و شام خداحافظی در یک خانهٔ حیاط‌دار.",
      ],
      stops: [{ name: ["Vakil Bazaar", "بازار وکیل"], lat: 29.6156, lng: 52.5342 }],
      meals: ["breakfast", "dinner"],
      image: "shiraz-bazaar",
    },
    {
      title: ["Departure", "خروج"],
      description: ["Transfer to Shiraz airport.", "انتقال به فرودگاه شیراز."],
      stops: [{ name: ["Shiraz Airport", "فرودگاه شیراز"], lat: 29.5392, lng: 52.5898 }],
      meals: ["breakfast"],
      image: "shiraz-airport",
    },
  ],
};
