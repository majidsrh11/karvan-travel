/**
 * Image manifest (brief §6.1). Every image slot in the template is declared
 * here, derived from the seeded database so slot ids always match what the
 * components ask for. Each slot carries a specific search query, orientation,
 * minimum width, focal point and alt text in both languages.
 */
import { getDatabase } from "../../src/lib/mock/db";
import type { Destination } from "../../src/lib/schemas";

export type Orientation = "landscape" | "portrait" | "square";

export interface ImageSlot {
  id: string;
  category: string;
  query: string;
  fallbackQueries: string[];
  orientation: Orientation;
  minWidth: number;
  focalPoint: { x: number; y: number };
  alt: { en: string; fa: string };
}

/** Specific, searchable phrases per destination (not just the country name). */
const DESTINATION_QUERIES: Record<string, [string, string]> = {
  kyoto: ["Kyoto Fushimi Inari torii gates morning", "Kinkaku-ji golden pavilion autumn"],
  tokyo: ["Tokyo Yanaka backstreet lanterns evening", "Tokyo skyline Shibuya dusk"],
  bali: ["Bali Tegallalang rice terrace morning", "Ubud temple gate Bali"],
  "ha-long-bay": ["Ha Long Bay limestone karst junk boat", "Lan Ha Bay Vietnam islands"],
  maldives: ["Maldives overwater villa turquoise lagoon", "Maldives aerial atoll"],
  jaipur: ["Jaipur Hawa Mahal pink facade", "Amber Fort Jaipur courtyard"],
  kerala: ["Kerala backwaters houseboat palm", "Kerala tea plantation hills"],
  santorini: ["Santorini Oia blue domes caldera", "Santorini caldera sunset cliff"],
  amalfi: ["Amalfi Coast Positano cliffside village", "Ravello lemon grove terrace"],
  paris: ["Paris Seine boulevard morning", "Paris Montmartre street cafe"],
  "swiss-alps": ["Zermatt Matterhorn alpine village", "Interlaken lake Brienz Switzerland"],
  iceland: ["Iceland Reynisfjara black sand beach", "Iceland Skogafoss waterfall"],
  norway: ["Norwegian fjord Geiranger waterfall", "Norway Lofoten village harbour"],
  istanbul: ["Istanbul Blue Mosque courtyard", "Istanbul Galata bridge ferry sunset"],
  cappadocia: ["Cappadocia hot air balloons sunrise valley", "Goreme cave dwellings Cappadocia"],
  dubai: ["Dubai desert dunes morning", "Dubai skyline marina dusk"],
  isfahan: ["Isfahan Naqsh-e Jahan square mosque dome", "Isfahan Si-o-se-pol bridge evening"],
  shiraz: ["Shiraz Nasir al-Mulk mosque stained glass", "Persepolis columns Iran"],
  yazd: ["Yazd windcatchers old city rooftops", "Yazd Jameh mosque minarets"],
  petra: ["Petra treasury rose rock Jordan", "Petra siq gorge path"],
  marrakech: ["Marrakech Jemaa el-Fna square dusk", "Marrakech riad courtyard tiles"],
  cairo: ["Giza pyramids desert morning", "Cairo Khan el-Khalili bazaar"],
  "maasai-mara": ["Maasai Mara wildebeest river crossing", "Maasai Mara lion savannah"],
  "cape-town": ["Cape Town Table Mountain harbour", "Cape Town Chapman's Peak drive"],
  zanzibar: ["Zanzibar dhow boat turquoise water", "Stone Town Zanzibar alley doors"],
  "machu-picchu": ["Machu Picchu ruins morning mist", "Sacred Valley Peru terraces"],
  patagonia: ["Patagonia Torres del Paine granite peaks", "Patagonia glacier Perito Moreno"],
  "new-york": ["New York skyline Manhattan dusk", "New York brownstone street morning"],
  banff: ["Banff Lake Louise turquoise canoe", "Moraine Lake Banff sunrise"],
  queenstown: ["Queenstown Lake Wakatipu Remarkables", "Milford Sound waterfall fjord"],
  sydney: ["Sydney Opera House harbour ferry", "Sydney Bondi coastal walk"],
};

const STYLE_QUERIES: Record<string, string> = {
  adventure: "hiking trail mountain ridge hikers",
  cultural: "old town temple courtyard travellers",
  beach: "tropical beach palm shade turquoise",
  honeymoon: "couple sunset terrace sea view",
  wildlife: "safari wildlife savannah animals",
  family: "family travel children exploring",
  wellness: "spa pool calm retreat morning",
  luxury: "luxury suite terrace view hotel",
};

function destinationSlots(destination: Destination): ImageSlot[] {
  const [primary, fallback] = DESTINATION_QUERIES[destination.id] ?? [
    `${destination.name.en} travel`,
    `${destination.name.en} landscape`,
  ];
  return [
    {
      id: `dest-${destination.id}-cover`,
      category: "destinations",
      query: primary,
      fallbackQueries: [fallback, `${destination.name.en} cityscape`],
      orientation: "landscape",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.45 },
      alt: {
        en: `${destination.name.en} — ${destination.summary.en}`,
        fa: `${destination.name.fa} — ${destination.summary.fa}`,
      },
    },
    ...Array.from({ length: 5 }, (_, index) => {
      const themes = ["landmark", "street", "food", "nature", "aerial"];
      const theme = themes[index];
      return {
        id: `dest-${destination.id}-${index + 1}`,
        category: "destinations",
        query: `${fallback} ${theme}`,
        fallbackQueries: [primary, `${destination.name.en} ${theme}`],
        orientation: (index === 4 ? "landscape" : index === 3 ? "landscape" : "landscape") as Orientation,
        minWidth: 1600,
        focalPoint: { x: 0.5, y: 0.5 },
        alt: {
          en: `${destination.name.en}, ${theme}`,
          fa: `${destination.name.fa}، ${theme}`,
        },
      } satisfies ImageSlot;
    }),
  ];
}

export function buildManifest(): ImageSlot[] {
  const db = getDatabase();
  const slots: ImageSlot[] = [];

  // Hero photography — one per hero slide. Queries are concrete place names
  // because image search matches landmarks well and poetic phrases badly
  // (learned in Phase 2: "Silk Road desert caravan dunes golden hour" returned
  // two unusable images, "Isfahan Naqsh-e Jahan Square" returned 210).
  const heroQueries = [
    "Isfahan Naqsh-e Jahan Square",
    "Kyoto Fushimi Inari torii",
    "Marrakech Jemaa el-Fna",
    "Santorini Oia caldera",
    "Maldives aerial atoll",
    "Petra Treasury Jordan",
  ];
  heroQueries.forEach((query, index) => {
    slots.push({
      id: `hero-${index + 1}`,
      category: "home-hero",
      query,
      fallbackQueries: ["travel landscape golden hour", "cinematic travel scene"],
      orientation: "landscape",
      minWidth: 2000,
      focalPoint: { x: 0.5, y: 0.4 },
      alt: { en: "Karvan journey", fa: "سفر کاروان" },
    });
  });

  // Destinations, six images each.
  for (const destination of db.destinations) slots.push(...destinationSlots(destination));

  // Travel styles — one tall card each.
  for (const [style, query] of Object.entries(STYLE_QUERIES)) {
    slots.push({
      id: `style-${style}`,
      category: "travel-styles",
      query,
      fallbackQueries: [`${style} travel`, "travel landscape"],
      orientation: "portrait",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.4 },
      alt: { en: `${style} travel`, fa: `سفر ${style}` },
    });
  }

  // Stays.
  for (const stay of db.stays) {
    slots.push({
      id: `stay-${stay.id}-1`,
      category: "stays",
      query: `${stay.name.en} hotel room interior`,
      fallbackQueries: ["boutique hotel room interior", "hotel terrace view"],
      orientation: "landscape",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.5 },
      alt: { en: stay.name.en, fa: stay.name.fa },
    });
    slots.push({
      id: `stay-${stay.id}-2`,
      category: "stays",
      query: `${stay.name.en} hotel exterior`,
      fallbackQueries: ["hotel exterior courtyard", "guesthouse garden"],
      orientation: "landscape",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.5 },
      alt: { en: `${stay.name.en} exterior`, fa: `نمای بیرونی ${stay.name.fa}` },
    });
  }

  // Extras.
  for (const extra of db.extras) {
    slots.push({
      id: extra.image,
      category: "activities",
      query: `${extra.name.en} travel activity`,
      fallbackQueries: ["travel activity", "local experience"],
      orientation: "landscape",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.5 },
      alt: { en: extra.name.en, fa: extra.name.fa },
    });
  }

  // Journal covers (reuse the destination gallery slot ids the db points at).
  for (const post of db.journal) {
    if (slots.some((slot) => slot.id === post.coverImage)) continue;
    slots.push({
      id: post.coverImage,
      category: "journal",
      query: `${post.title.en} travel`,
      fallbackQueries: ["travel writing landscape", "travel photography"],
      orientation: "landscape",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.45 },
      alt: { en: post.title.en, fa: post.title.fa },
    });
  }

  // Auth screens — one distinct image each.
  const authQueries = [
    "traveller looking at map terrace",
    "passport and boarding pass on table",
    "airport departure board evening",
    "hotel key and notebook on desk",
    "sunrise mountain trail hiker",
    "quiet beach palms morning",
  ];
  authQueries.forEach((query, index) => {
    slots.push({
      id: `auth-${index + 1}`,
      category: "auth",
      query,
      fallbackQueries: ["travel preparation", "travel documents"],
      orientation: "portrait",
      minWidth: 1600,
      focalPoint: { x: 0.5, y: 0.4 },
      alt: { en: "Travel preparation", fa: "آماده‌سازی سفر" },
    });
  });

  // System pages.
  slots.push({
    id: "system-404",
    category: "system",
    query: "desert dunes empty road horizon",
    fallbackQueries: ["desert sand dunes"],
    orientation: "landscape",
    minWidth: 1600,
    focalPoint: { x: 0.5, y: 0.5 },
    alt: { en: "A road that leads nowhere", fa: "جاده‌ای که به جایی نمی‌رسد" },
  });
  slots.push({
    id: "system-maintenance",
    category: "system",
    query: "compass on wooden table",
    fallbackQueries: ["old compass travel", "compass navigation"],
    orientation: "landscape",
    minWidth: 1600,
    focalPoint: { x: 0.5, y: 0.5 },
    alt: { en: "Maintenance", fa: "در حال به‌روزرسانی" },
  });

  // About / company.
  ["travel planning desk map", "guides briefing outdoors", "team reviewing itinerary"].forEach(
    (query, index) => {
      slots.push({
        id: `about-${index + 1}`,
        category: "about",
        query,
        fallbackQueries: ["travel planning", "team meeting"],
        orientation: "landscape",
        minWidth: 1600,
        focalPoint: { x: 0.5, y: 0.45 },
        alt: { en: "The Karvan team", fa: "تیم کاروان" },
      });
    },
  );

  return slots;
}
