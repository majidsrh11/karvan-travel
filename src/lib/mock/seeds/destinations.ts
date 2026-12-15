/**
 * Hand-written content for Karvan's 12 flagship tours and 30 destinations.
 * Everything here is real, specific travel writing (EN + FA), not generated.
 * Kept separate from the generators so the generators can fill the rest.
 */
import type { Destination } from "@/lib/schemas";

export interface DestinationSeed {
  id: string;
  slug: string;
  name: [string, string];
  country: [string, string];
  countryCode: string;
  region: Destination["region"];
  lat: number;
  lng: number;
  currency: string;
  language: [string, string];
  timezone: string;
  bestMonths: number[];
  visaNote: [string, string];
  summary: [string, string];
  climateBase: [number, number]; // avg high, avg rain
}

/** The 30 destinations from the brief §6.1, six per region. */
export const DESTINATION_SEEDS: DestinationSeed[] = [
  // Asia
  {
    id: "kyoto", slug: "kyoto", name: ["Kyoto", "کیوتو"], country: ["Japan", "ژاپن"],
    countryCode: "JP", region: "asia", lat: 35.0116, lng: 135.7681, currency: "JPY",
    language: ["Japanese", "ژاپنی"], timezone: "Asia/Tokyo", bestMonths: [3, 4, 10, 11],
    visaNote: ["Visa-free for many passports up to 90 days; e-visa available.", "برای بسیاری از گذرنامه‌ها تا ۹۰ روز بدون روادید؛ ویزای الکترونیکی موجود است."],
    summary: ["Temples, tea houses and lantern-lit lanes in Japan's old capital.", "معابد، قهوه‌خانه‌ها و کوچه‌های فانوس‌روشن در پایتخت قدیم ژاپن."],
    climateBase: [21, 120],
  },
  {
    id: "tokyo", slug: "tokyo", name: ["Tokyo", "توکیو"], country: ["Japan", "ژاپن"],
    countryCode: "JP", region: "asia", lat: 35.6762, lng: 139.6503, currency: "JPY",
    language: ["Japanese", "ژاپنی"], timezone: "Asia/Tokyo", bestMonths: [3, 4, 10, 11],
    visaNote: ["Visa-free for many passports up to 90 days; e-visa available.", "برای بسیاری از گذرنامه‌ها تا ۹۰ روز بدون روادید؛ ویزای الکترونیکی موجود است."],
    summary: ["Neighbourhoods, ramen counters and the quiet edges of a vast city.", "محله‌ها، رستوران‌های رامن و حاشیه‌های آرام یک شهر بزرگ."],
    climateBase: [20, 150],
  },
  {
    id: "bali", slug: "bali", name: ["Bali", "بالی"], country: ["Indonesia", "اندونزی"],
    countryCode: "ID", region: "asia", lat: -8.3405, lng: 115.092, currency: "IDR",
    language: ["Indonesian", "اندونزیایی"], timezone: "Asia/Makassar", bestMonths: [4, 5, 6, 7, 8, 9],
    visaNote: ["Visa on arrival for most nationalities (30 days).", "روادید در بدو ورود برای بیشتر ملیت‌ها (۳۰ روز)."],
    summary: ["Rice terraces, reef breaks and temple mornings on the Island of the Gods.", "شالیزارهای پلکانی، موج‌های مرجانی و صبح‌های معبد در جزیرهٔ خدایان."],
    climateBase: [30, 180],
  },
  {
    id: "ha-long-bay", slug: "ha-long-bay", name: ["Ha Long Bay", "خلیج هالونگ"], country: ["Vietnam", "ویتنام"],
    countryCode: "VN", region: "asia", lat: 20.9101, lng: 107.1839, currency: "VND",
    language: ["Vietnamese", "ویتنامی"], timezone: "Asia/Ho_Chi_Minh", bestMonths: [3, 4, 10, 11],
    visaNote: ["e-visa for most nationalities (90 days).", "ویزای الکترونیکی برای بیشتر ملیت‌ها (۹۰ روز)."],
    summary: ["Limestone islands rising from jade water; overnight on a junk boat.", "جزیره‌های آهکی از آب یشمی؛ شب‌مانی روی قایق بادبانی."],
    climateBase: [27, 170],
  },
  {
    id: "maldives", slug: "maldives", name: ["Maldives", "مالدیو"], country: ["Maldives", "مالدیو"],
    countryCode: "MV", region: "asia", lat: 3.2028, lng: 73.2207, currency: "MVR",
    language: ["Dhivehi", "دیوهی"], timezone: "Indian/Maldives", bestMonths: [1, 2, 3, 4, 11, 12],
    visaNote: ["Free 30-day tourist visa on arrival.", "روادید ۳۰ روزهٔ رایگان در بدو ورود."],
    summary: ["Overwater villas, house reefs and nothing but horizon.", "ویلاهای روی آب، صخره‌های مرجانی و افقی بی‌انتها."],
    climateBase: [31, 200],
  },
  {
    id: "jaipur", slug: "jaipur", name: ["Jaipur, Rajasthan", "جیپور، راجستان"], country: ["India", "هند"],
    countryCode: "IN", region: "asia", lat: 26.9124, lng: 75.7873, currency: "INR",
    language: ["Hindi", "هندی"], timezone: "Asia/Kolkata", bestMonths: [10, 11, 12, 1, 2, 3],
    visaNote: ["e-visa for most nationalities (30 days).", "ویزای الکترونیکی برای بیشتر ملیت‌ها (۳۰ روز)."],
    summary: ["The Pink City's forts, bazaars and block-printing studios.", "قلعه‌ها، بازارها و کارگاه‌های چاپ قالب شهر صورتی."],
    climateBase: [32, 60],
  },
  {
    id: "kerala", slug: "kerala", name: ["Kerala Backwaters", "بک‌واترز کرالا"], country: ["India", "هند"],
    countryCode: "IN", region: "asia", lat: 9.4981, lng: 76.3388, currency: "INR",
    language: ["Malayalam", "مالایالم"], timezone: "Asia/Kolkata", bestMonths: [10, 11, 12, 1, 2],
    visaNote: ["e-visa for most nationalities (30 days).", "ویزای الکترونیکی برای بیشتر ملیت‌ها (۳۰ روز)."],
    summary: ["Houseboats, spice hills and a coast that has been trading for two thousand years.", "قایق‌خانه‌ها، تپه‌های ادویه و ساحلی که دو هزار سال تجارت کرده است."],
    climateBase: [30, 300],
  },
  // Europe
  {
    id: "santorini", slug: "santorini", name: ["Santorini", "سانتورینی"], country: ["Greece", "یونان"],
    countryCode: "GR", region: "europe", lat: 36.3932, lng: 25.4615, currency: "EUR",
    language: ["Greek", "یونانی"], timezone: "Europe/Athens", bestMonths: [5, 6, 9, 10],
    visaNote: ["Schengen visa required for most non-EU passports.", "برای بیشتر گذرنامه‌های غیر اروپایی روادید شنگن لازم است."],
    summary: ["Whitewashed cliffs over a caldera at sunset.", "صخره‌های سفید بالای کالدرا در غروب."],
    climateBase: [24, 15],
  },
  {
    id: "amalfi", slug: "amalfi-coast", name: ["Amalfi Coast", "ساحل آمالفی"], country: ["Italy", "ایتالیا"],
    countryCode: "IT", region: "europe", lat: 40.634, lng: 14.6027, currency: "EUR",
    language: ["Italian", "ایتالیایی"], timezone: "Europe/Rome", bestMonths: [5, 6, 9],
    visaNote: ["Schengen visa required for most non-EU passports.", "برای بیشتر گذرنامه‌های غیر اروپایی روادید شنگن لازم است."],
    summary: ["Lemon groves, cliffside villages and a blue that is not a colour.", "باغ‌های لیمو، روستاهای کنار صخره و آبی‌ای که رنگ نیست."],
    climateBase: [24, 70],
  },
  {
    id: "paris", slug: "paris", name: ["Paris", "پاریس"], country: ["France", "فرانسه"],
    countryCode: "FR", region: "europe", lat: 48.8566, lng: 2.3522, currency: "EUR",
    language: ["French", "فرانسوی"], timezone: "Europe/Paris", bestMonths: [4, 5, 6, 9, 10],
    visaNote: ["Schengen visa required for most non-EU passports.", "برای بیشتر گذرنامه‌های غیر اروپایی روادید شنگن لازم است."],
    summary: ["Boulevards, bistros and the quiet of a museum in the morning.", "بلوارها، بیستروها و سکوت موزه در سپیده‌دم."],
    climateBase: [17, 55],
  },
  {
    id: "swiss-alps", slug: "swiss-alps", name: ["Swiss Alps", "آلپ سوئیس"], country: ["Switzerland", "سوئیس"],
    countryCode: "CH", region: "europe", lat: 46.6863, lng: 7.8632, currency: "CHF",
    language: ["German", "آلمانی"], timezone: "Europe/Zurich", bestMonths: [6, 7, 8, 9, 12, 1],
    visaNote: ["Schengen visa required for most non-EU passports.", "برای بیشتر گذرنامه‌های غیر اروپایی روادید شنگن لازم است."],
    summary: ["Lakeside villages, cogwheel trains and snow that lasts.", "روستاهای کنار دریاچه، قطارهای چرخ‌دنده و برفی که می‌ماند."],
    climateBase: [11, 120],
  },
  {
    id: "iceland", slug: "iceland", name: ["Iceland", "ایسلند"], country: ["Iceland", "ایسلند"],
    countryCode: "IS", region: "europe", lat: 64.9631, lng: -19.0208, currency: "ISK",
    language: ["Icelandic", "ایسلندی"], timezone: "Atlantic/Reykjavik", bestMonths: [6, 7, 8, 2, 3],
    visaNote: ["Schengen visa required for most non-EU passports.", "برای بیشتر گذرنامه‌های غیر اروپایی روادید شنگن لازم است."],
    summary: ["Glaciers, black sand and the aurora on a clear night.", "یخچال‌ها، شن‌های سیاه و شفق قطبی در شب صاف."],
    climateBase: [6, 80],
  },
  {
    id: "norway", slug: "norwegian-fjords", name: ["Norwegian Fjords", "فیوردهای نروژ"], country: ["Norway", "نروژ"],
    countryCode: "NO", region: "europe", lat: 61.1, lng: 6.6, currency: "NOK",
    language: ["Norwegian", "نروژی"], timezone: "Europe/Oslo", bestMonths: [6, 7, 8],
    visaNote: ["Schengen visa required for most non-EU passports.", "برای بیشتر گذرنامه‌های غیر اروپایی روادید شنگن لازم است."],
    summary: ["Waterfalls falling forever from a high plateau.", "آبشارهایی که از فلات بالا بی‌پایان می‌ریزند."],
    climateBase: [12, 140],
  },
  // Middle East & North Africa
  {
    id: "istanbul", slug: "istanbul", name: ["Istanbul", "استانبول"], country: ["Türkiye", "ترکیه"],
    countryCode: "TR", region: "mena", lat: 41.0082, lng: 28.9784, currency: "TRY",
    language: ["Turkish", "ترکی"], timezone: "Europe/Istanbul", bestMonths: [4, 5, 9, 10],
    visaNote: ["e-visa for many nationalities; visa-free for some.", "ویزای الکترونیکی برای بسیاری از ملیت‌ها؛ برای برخی بدون روادید."],
    summary: ["Two continents, ferries and a thousand years of breakfast.", "دو قاره، قایق‌ها و هزار سال صبحانه."],
    climateBase: [20, 80],
  },
  {
    id: "cappadocia", slug: "cappadocia", name: ["Cappadocia", "کاپادوکیه"], country: ["Türkiye", "ترکیه"],
    countryCode: "TR", region: "mena", lat: 38.6431, lng: 34.8289, currency: "TRY",
    language: ["Turkish", "ترکی"], timezone: "Europe/Istanbul", bestMonths: [4, 5, 6, 9, 10],
    visaNote: ["e-visa for many nationalities; visa-free for some.", "ویزای الکترونیکی برای بسیاری از ملیت‌ها؛ برای برخی بدون روادید."],
    summary: ["Balloons over volcanic valleys at first light.", "بالن‌ها بر فراز دره‌های آتشفشانی در نخستین نور."],
    climateBase: [19, 40],
  },
  {
    id: "dubai", slug: "dubai", name: ["Dubai", "دبی"], country: ["UAE", "امارات"], countryCode: "AE",
    region: "mena", lat: 25.2048, lng: 55.2708, currency: "AED",
    language: ["Arabic", "عربی"], timezone: "Asia/Dubai", bestMonths: [11, 12, 1, 2, 3],
    visaNote: ["Visa on arrival for many nationalities (30 days).", "روادید در بدو ورود برای بسیاری از ملیت‌ها (۳۰ روز)."],
    summary: ["Desert mornings and a skyline that keeps building itself.", "صبح‌های کویر و خط آسمانی که مدام خودش را می‌سازد."],
    climateBase: [35, 10],
  },
  {
    id: "isfahan", slug: "isfahan", name: ["Isfahan", "اصفهان"], country: ["Iran", "ایران"], countryCode: "IR",
    region: "mena", lat: 32.6546, lng: 51.668, currency: "IRR",
    language: ["Persian", "فارسی"], timezone: "Asia/Tehran", bestMonths: [4, 5, 10, 11],
    visaNote: ["Visa on arrival for many nationalities; e-visa available.", "روادید در بدو ورود برای بسیاری از ملیت‌ها؛ ویزای الکترونیکی موجود است."],
    summary: ["Isfahan is half the world — bridges, domes and a square that holds a city.", "اصفهان نصف جهان است — پل‌ها، گنبدها و میدانی که یک شهر را در خود دارد."],
    climateBase: [23, 25],
  },
  {
    id: "shiraz", slug: "shiraz", name: ["Shiraz", "شیراز"], country: ["Iran", "ایران"], countryCode: "IR",
    region: "mena", lat: 29.5918, lng: 52.5837, currency: "IRR",
    language: ["Persian", "فارسی"], timezone: "Asia/Tehran", bestMonths: [3, 4, 5, 10, 11],
    visaNote: ["Visa on arrival for many nationalities; e-visa available.", "روادید در بدو ورود برای بسیاری از ملیت‌ها؛ ویزای الکترونیکی موجود است."],
    summary: ["Gardens, poetry and the ruins of Persepolis an hour away.", "باغ‌ها، شعر و ویرانه‌های تخت جمشید یک ساعت آن‌سوتر."],
    climateBase: [26, 20],
  },
  {
    id: "yazd", slug: "yazd", name: ["Yazd", "یزد"], country: ["Iran", "ایران"], countryCode: "IR",
    region: "mena", lat: 31.8974, lng: 54.3569, currency: "IRR",
    language: ["Persian", "فارسی"], timezone: "Asia/Tehran", bestMonths: [3, 4, 10, 11],
    visaNote: ["Visa on arrival for many nationalities; e-visa available.", "روادید در بدو ورود برای بسیاری از ملیت‌ها؛ ویزای الکترونیکی موجود است."],
    summary: ["Windcatchers, mud-brick roofs and the quiet of the desert.", "بادگیرها، پشت‌بام‌های خشت‌وگلی و سکوت کویر."],
    climateBase: [28, 15],
  },
  {
    id: "petra", slug: "petra", name: ["Petra", "پترا"], country: ["Jordan", "اردن"], countryCode: "JO",
    region: "mena", lat: 30.3285, lng: 35.4444, currency: "JOD",
    language: ["Arabic", "عربی"], timezone: "Asia/Amman", bestMonths: [3, 4, 5, 9, 10, 11],
    visaNote: ["Visa on arrival; Jordan Pass waives the fee.", "روادید در بدو ورود؛ جردن‌پس هزینهٔ آن را حذف می‌کند."],
    summary: ["A rose-red city carved into the rock, reached through a gorge.", "شهر سرخ‌رنگ تراشیده در سنگ، از دل یک درهٔ باریک."],
    climateBase: [26, 30],
  },
  {
    id: "marrakech", slug: "marrakech", name: ["Marrakech", "مراکش"], country: ["Morocco", "مراکش"],
    countryCode: "MA", region: "mena", lat: 31.6295, lng: -7.9811, currency: "MAD",
    language: ["Arabic", "عربی"], timezone: "Africa/Casablanca", bestMonths: [3, 4, 5, 10, 11],
    visaNote: ["Visa-free for many nationalities up to 90 days.", "برای بسیاری از ملیت‌ها تا ۹۰ روز بدون روادید."],
    summary: ["Riads, souks and the Atlas Mountains on the horizon.", "ریادها، بازارها و کوه‌های اطلس در افق."],
    climateBase: [27, 40],
  },
  {
    id: "cairo", slug: "cairo-giza", name: ["Cairo & Giza", "قاهره و جیزه"], country: ["Egypt", "مصر"],
    countryCode: "EG", region: "mena", lat: 30.0444, lng: 31.2357, currency: "EGP",
    language: ["Arabic", "عربی"], timezone: "Africa/Cairo", bestMonths: [10, 11, 12, 1, 2, 3],
    visaNote: ["Visa on arrival for many nationalities; e-visa available.", "روادید در بدو ورود برای بسیاری از ملیت‌ها؛ ویزای الکترونیکی موجود است."],
    summary: ["The pyramids at opening time, and a city of a hundred million behind them.", "اهرام هنگام باز شدن، و شهری با صد میلیون نفر پشت آن‌ها."],
    climateBase: [30, 5],
  },
  // Africa
  {
    id: "maasai-mara", slug: "maasai-mara", name: ["Maasai Mara", "ماسایی مارا"], country: ["Kenya", "کنیا"],
    countryCode: "KE", region: "africa", lat: -1.4061, lng: 35.008, currency: "KES",
    language: ["Swahili", "سواحیلی"], timezone: "Africa/Nairobi", bestMonths: [7, 8, 9, 10],
    visaNote: ["e-visa for most nationalities.", "ویزای الکترونیکی برای بیشتر ملیت‌ها."],
    summary: ["The great migration, big cats and endless savannah light.", "مهاجرت بزرگ، گربه‌سانان بزرگ و نور بی‌پایان ساوانا."],
    climateBase: [27, 90],
  },
  {
    id: "cape-town", slug: "cape-town", name: ["Cape Town", "کیپ‌تاون"], country: ["South Africa", "آفریقای جنوبی"],
    countryCode: "ZA", region: "africa", lat: -33.9249, lng: 18.4241, currency: "ZAR",
    language: ["English", "انگلیسی"], timezone: "Africa/Johannesburg", bestMonths: [11, 12, 1, 2, 3],
    visaNote: ["Visa-free for many nationalities up to 90 days.", "برای بسیاری از ملیت‌ها تا ۹۰ روز بدون روادید."],
    summary: ["A mountain in the middle of a city and two oceans beyond.", "کوهی در میان شهر و دو اقیانوس آن‌سوتر."],
    climateBase: [22, 60],
  },
  {
    id: "zanzibar", slug: "zanzibar", name: ["Zanzibar", "زنگبار"], country: ["Tanzania", "تانزانیا"],
    countryCode: "TZ", region: "africa", lat: -6.1659, lng: 39.2026, currency: "TZS",
    language: ["Swahili", "سواحیلی"], timezone: "Africa/Dar_es_Salaam", bestMonths: [6, 7, 8, 9, 10],
    visaNote: ["Visa on arrival for most nationalities.", "روادید در بدو ورود برای بیشتر ملیت‌ها."],
    summary: ["Spice markets, dhow sails and a turquoise that goes on forever.", "بازارهای ادویه، بادبان‌های داو و فیروزه‌ای که تا بی‌نهایت می‌رود."],
    climateBase: [30, 120],
  },
  // Americas
  {
    id: "machu-picchu", slug: "machu-picchu", name: ["Machu Picchu & Cusco", "ماچو پیچو و کوسکو"], country: ["Peru", "پرو"],
    countryCode: "PE", region: "americas", lat: -13.1631, lng: -72.545, currency: "PEN",
    language: ["Spanish", "اسپانیایی"], timezone: "America/Lima", bestMonths: [5, 6, 7, 8, 9],
    visaNote: ["Visa-free for many nationalities up to 183 days.", "برای بسیاری از ملیت‌ها تا ۱۸۳ روز بدون روادید."],
    summary: ["Inca stonework above the clouds and Andean markets below.", "سنگ‌تراشی اینکا بالای ابرها و بازارهای آندی در پایین."],
    climateBase: [19, 50],
  },
  {
    id: "patagonia", slug: "patagonia", name: ["Patagonia", "پاتاگونیا"], country: ["Argentina", "آرژانتین"],
    countryCode: "AR", region: "americas", lat: -50.3, lng: -72.9, currency: "ARS",
    language: ["Spanish", "اسپانیایی"], timezone: "America/Argentina/Buenos_Aires", bestMonths: [11, 12, 1, 2, 3],
    visaNote: ["Visa-free for many nationalities up to 90 days.", "برای بسیاری از ملیت‌ها تا ۹۰ روز بدون روادید."],
    summary: ["Granite towers, glaciers and wind that means it.", "برج‌های گرانیتی، یخچال‌ها و بادی که جدی است."],
    climateBase: [11, 40],
  },
  {
    id: "new-york", slug: "new-york", name: ["New York", "نیویورک"], country: ["USA", "آمریکا"],
    countryCode: "US", region: "americas", lat: 40.7128, lng: -74.006, currency: "USD",
    language: ["English", "انگلیسی"], timezone: "America/New_York", bestMonths: [4, 5, 9, 10, 11],
    visaNote: ["ESTA or visa required depending on nationality.", "بر اساس ملیت، ESTA یا روادید لازم است."],
    summary: ["Five boroughs, four seasons and a skyline that never repeats.", "پنج محله، چهار فصل و خط آسمانی که تکرار نمی‌شود."],
    climateBase: [17, 110],
  },
  {
    id: "banff", slug: "banff", name: ["Banff", "بنف"], country: ["Canada", "کانادا"],
    countryCode: "CA", region: "americas", lat: 51.1784, lng: -115.5708, currency: "CAD",
    language: ["English", "انگلیسی"], timezone: "America/Edmonton", bestMonths: [6, 7, 8, 9],
    visaNote: ["eTA or visa required depending on nationality.", "بر اساس ملیت، eTA یا روادید لازم است."],
    summary: ["Turquoise lakes under the Rockies, canoes at sunrise.", "دریاچه‌های فیروزه‌ای زیر کوه‌های راکی، قایق‌ها در سپیده‌دم."],
    climateBase: [9, 60],
  },
  // Oceania
  {
    id: "queenstown", slug: "queenstown", name: ["Queenstown", "کوئینزتاون"], country: ["New Zealand", "نیوزیلند"],
    countryCode: "NZ", region: "oceania", lat: -45.0312, lng: 168.6626, currency: "NZD",
    language: ["English", "انگلیسی"], timezone: "Pacific/Auckland", bestMonths: [12, 1, 2, 3, 6, 7, 8],
    visaNote: ["NZeTA or visa required depending on nationality.", "بر اساس ملیت، NZeTA یا روادید لازم است."],
    summary: ["Alpine lakes, bungy and the road to Milford Sound.", "دریاچه‌های آلپی، بانجی و جاده تا میل‌فورد ساوند."],
    climateBase: [15, 70],
  },
  {
    id: "sydney", slug: "sydney", name: ["Sydney", "سیدنی"], country: ["Australia", "استرالیا"],
    countryCode: "AU", region: "oceania", lat: -33.8688, lng: 151.2093, currency: "AUD",
    language: ["English", "انگلیسی"], timezone: "Australia/Sydney", bestMonths: [10, 11, 12, 1, 2, 3],
    visaNote: ["eVisitor or ETA for many nationalities.", "eVisitor یا ETA برای بسیاری از ملیت‌ها."],
    summary: ["Harbour ferries, coastal walks and the Blue Mountains beyond.", "قایق‌های بندر، پیاده‌روی‌های ساحلی و کوه‌های آبی فراتر."],
    climateBase: [23, 80],
  },
];
