/** Hand-written stays and extras referenced by the flagship itineraries. */


export interface StaySeed {
  id: string;
  name: [string, string];
  destinationId: string;
  stars: number;
  roomType: [string, string];
  amenities: string[];
  rating: number;
}

export const STAY_SEEDS: StaySeed[] = [
  { id: "stay-kyoto-ryokan", name: ["Ryokan Higashiyama", "ریوکان هیگاشی‌یاما"], destinationId: "kyoto", stars: 5, roomType: ["Tatami room, garden view", "اتاق تاتامی با نمای باغ"], amenities: ["onsen", "kaiseki", "garden"], rating: 4.8 },
  { id: "stay-kyoto-machiya", name: ["Machiya Kamo", "ماچیای کامو"], destinationId: "kyoto", stars: 4, roomType: ["Whole townhouse", "تمام خانه"], amenities: ["kitchen", "courtyard"], rating: 4.6 },
  { id: "stay-isfahan-abbasi", name: ["Abbasi Caravanserai", "کاروانسرای عباسی"], destinationId: "isfahan", stars: 5, roomType: ["Garden suite", "سوئیت باغ"], amenities: ["courtyard", "hammam"], rating: 4.7 },
  { id: "stay-yazd-house", name: ["Khan-e Yazd", "خانهٔ یزد"], destinationId: "yazd", stars: 4, roomType: ["Windcatcher room", "اتاق بادگیر"], amenities: ["rooftop", "breakfast"], rating: 4.5 },
  { id: "stay-shiraz-garden", name: ["Bagh-e Shiraz", "باغ شیراز"], destinationId: "shiraz", stars: 4, roomType: ["Orange-grove suite", "سوئیت نارنجستان"], amenities: ["garden", "pool"], rating: 4.4 },
  { id: "stay-bali-guesthouse", name: ["Ubud Rice Guesthouse", "مهمان‌خانهٔ شالیزار اوبود"], destinationId: "bali", stars: 3, roomType: ["Garden bungalow", "بانگالوی باغ"], amenities: ["pool", "breakfast"], rating: 4.3 },
  { id: "stay-bali-amed", name: ["Amed Reef Bungalows", "بانگالوهای صخرهٔ آمد"], destinationId: "bali", stars: 3, roomType: ["Sea-view bungalow", "بانگالوی رو به دریا"], amenities: ["reef", "snorkelling"], rating: 4.5 },
  { id: "stay-santorini-cave", name: ["Caldera Cave Suites", "سوئیت‌های غاری کالدرا"], destinationId: "santorini", stars: 5, roomType: ["Cave suite with plunge pool", "سوئیت غاری با استخر کوچک"], amenities: ["plunge-pool", "terrace"], rating: 4.9 },
  { id: "stay-iceland-guesthouse", name: ["Vik Guesthouse", "مهمان‌خانهٔ ویک"], destinationId: "iceland", stars: 3, roomType: ["Double with aurora window", "اتاق دو نفره با پنجرهٔ شفق"], amenities: ["hot-tub", "breakfast"], rating: 4.4 },
  { id: "stay-marrakech-riad", name: ["Riad Jemaa", "ریاد جامع"], destinationId: "marrakech", stars: 4, roomType: ["Courtyard suite", "سوئیت حیاط"], amenities: ["courtyard", "rooftop", "hammam"], rating: 4.6 },
  { id: "stay-atlas-guesthouse", name: ["Imlil Mountain House", "خانهٔ کوهستان ایملیل"], destinationId: "marrakech", stars: 3, roomType: ["Terrace room", "اتاق تراس"], amenities: ["terrace", "dinner"], rating: 4.4 },
  { id: "stay-mara-camp", name: ["Mara Tented Camp", "کمپ چادری مارا"], destinationId: "maasai-mara", stars: 5, roomType: ["Luxury tent", "چادر لوکس"], amenities: ["bush-dinner", "game-drive"], rating: 4.9 },
  { id: "stay-cappadocia-cave", name: ["Göreme Cave Hotel", "هتل غاری گورمه"], destinationId: "cappadocia", stars: 4, roomType: ["Cave room", "اتاق غاری"], amenities: ["terrace", "balloon-view"], rating: 4.7 },
  { id: "stay-amalfi-cliff", name: ["Positano Cliff Hotel", "هتل صخرهٔ پوزیتانو"], destinationId: "amalfi", stars: 5, roomType: ["Sea-view terrace room", "اتاق تراس رو به دریا"], amenities: ["pool", "terrace"], rating: 4.8 },
  { id: "stay-halong-junk", name: ["Lan Ha Junk", "قایق بادبانی لان‌ها"], destinationId: "ha-long-bay", stars: 4, roomType: ["Deluxe cabin", "کابین دلکس"], amenities: ["kayak", "deck-dinner"], rating: 4.7 },
  { id: "stay-cusco-boutique", name: ["San Blas Boutique", "بوتیک سن بلاس"], destinationId: "machu-picchu", stars: 4, roomType: ["Courtyard room", "اتاق حیاط"], amenities: ["oxygen", "coca-tea"], rating: 4.5 },
  { id: "stay-sacred-valley-lodge", name: ["Urubamba Valley Lodge", "لژ درهٔ اوروبامبا"], destinationId: "machu-picchu", stars: 4, roomType: ["Garden casita", "کازیتای باغ"], amenities: ["garden", "fire"], rating: 4.6 },
  { id: "stay-queenstown-lodge", name: ["Lake Wakatipu Lodge", "لژ دریاچهٔ واکاتیپو"], destinationId: "queenstown", stars: 4, roomType: ["Lake-view room", "اتاق رو به دریاچه"], amenities: ["fire", "breakfast"], rating: 4.7 },
  { id: "stay-gibbston-farm", name: ["Gibbston Farmstay", "اقامتگاه مزرعهٔ گیبستون"], destinationId: "queenstown", stars: 3, roomType: ["Farm cottage", "کلبهٔ مزرعه"], amenities: ["vineyard", "breakfast"], rating: 4.5 },
  { id: "stay-paris-atelier", name: ["Atelier Marais", "آتلیهٔ ماره"], destinationId: "paris", stars: 4, roomType: ["Loft room", "اتاق لوفت"], amenities: ["kitchen", "terrace"], rating: 4.5 },
  { id: "stay-swiss-chalet", name: ["Zermatt Chalet", "شالهٔ زرمات"], destinationId: "swiss-alps", stars: 4, roomType: ["Alpine chalet", "شالهٔ آلپی"], amenities: ["fire", "ski-room"], rating: 4.7 },
  { id: "stay-norway-fjord", name: ["Fjord Cabin", "کابین فیورد"], destinationId: "norway", stars: 4, roomType: ["Cabin with fjord view", "کابین با نمای فیورد"], amenities: ["sauna", "kayak"], rating: 4.8 },
  { id: "stay-cape-town-guest", name: ["Table Mountain Guesthouse", "مهمان‌خانهٔ تیبل‌مانتین"], destinationId: "cape-town", stars: 4, roomType: ["Mountain-view room", "اتاق رو به کوه"], amenities: ["pool", "breakfast"], rating: 4.6 },
  { id: "stay-zanzibar-beach", name: ["Nungwi Beach Bungalow", "بانگالوی ساحل نونگوی"], destinationId: "zanzibar", stars: 4, roomType: ["Beach bungalow", "بانگالوی ساحلی"], amenities: ["beach", "dhow"], rating: 4.5 },
];

export interface ExtraSeed {
  id: string;
  name: [string, string];
  category: "insurance" | "transfer" | "activity" | "upgrade" | "night";
  priceCents: number;
  description: [string, string];
}

export const EXTRA_SEEDS: ExtraSeed[] = [
  { id: "extra-insurance-basic", name: ["Travel insurance — Basic", "بیمهٔ سفر — پایه"], category: "insurance", priceCents: 4500, description: ["Medical cover to $50,000 and trip cancellation.", "پوشش پزشکی تا ۵۰٬۰۰۰ دلار و لغو سفر."] },
  { id: "extra-insurance-plus", name: ["Travel insurance — Plus", "بیمهٔ سفر — پلاس"], category: "insurance", priceCents: 8900, description: ["Medical to $250,000, baggage, and adventure sports.", "پزشکی تا ۲۵۰٬۰۰۰ دلار، بار و ورزش‌های ماجراجویانه."] },
  { id: "extra-transfer-private", name: ["Private airport transfer", "انتقال خصوصی فرودگاه"], category: "transfer", priceCents: 6500, description: ["A driver waiting with your name, both ways.", "راننده با نام شما، رفت و برگشت."] },
  { id: "extra-room-single", name: ["Single room supplement", "افزایش قیمت اتاق یک‌نفره"], category: "upgrade", priceCents: 42000, description: ["Your own room, no sharing.", "اتاق خودتان، بدون هم‌اتاق."] },
  { id: "extra-night-before", name: ["Extra night before the tour", "شب اضافه پیش از تور"], category: "night", priceCents: 12000, description: ["Arrive a day early and sleep off the flight.", "یک روز زودتر برسید و خستگی پرواز را بخوابانید."] },
  { id: "extra-activity-cooking", name: ["Hands-on cooking class", "کلاس آشپزی عملی"], category: "activity", priceCents: 7500, description: ["Three hours with a local cook, then you eat it.", "سه ساعت با آشپزی محلی، بعد خودتان می‌خورید."] },
  { id: "extra-activity-photo", name: ["Dawn photo walk", "پیاده‌روی عکاسی سپیده‌دم"], category: "activity", priceCents: 5500, description: ["Two hours with a photographer, at first light.", "دو ساعت با یک عکاس، در نخستین نور."] },
  { id: "extra-activity-spa", name: ["Hammam & spa afternoon", "بعدازظهر حمام و اسپا"], category: "activity", priceCents: 9000, description: ["Traditional hammam, scrub and rest.", "حمام سنتی، کیسه‌کشیدن و استراحت."] },
];
