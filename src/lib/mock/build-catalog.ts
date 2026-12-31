import { faker } from "@faker-js/faker";
import type { Destination, Departure, Tour, Localized } from "@/lib/schemas";
import { DESTINATION_SEEDS } from "@/lib/mock/seeds/destinations";
import { FLAGSHIP_TOURS } from "@/lib/mock/seeds/tours";
import { climateFor } from "@/lib/mock/seeds/climate";
import { addDays, isoDate, today } from "@/lib/mock/dates";

const L = (en: string, fa: string): Localized => ({ en, fa });

export const SEED = 20260401;

export function imageSlotsForDestination(id: string): string[] {
  return [`dest-${id}-cover`, ...Array.from({ length: 5 }, (_, i) => `dest-${id}-${i + 1}`)];
}

/** Deterministic hash, so a day's semantic key maps to a stable gallery slot. */
function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

function dayImage(destinationId: string, name: string): string {
  const slots = imageSlotsForDestination(destinationId);
  return slots[1 + (hashString(name) % 5)];
}

export function buildDestinations(): Destination[] {
  return DESTINATION_SEEDS.map((seed) => ({
    id: seed.id,
    slug: seed.slug,
    name: L(...seed.name),
    country: L(...seed.country),
    countryCode: seed.countryCode,
    region: seed.region,
    lat: seed.lat,
    lng: seed.lng,
    currency: seed.currency,
    language: L(...seed.language),
    timezone: seed.timezone,
    bestMonths: seed.bestMonths,
    visaNote: L(...seed.visaNote),
    summary: L(...seed.summary),
    climate: climateFor(seed),
    images: imageSlotsForDestination(seed.id),
  }));
}

export function buildTours(destinations: Destination[]): Tour[] {
  const byId = new Map(destinations.map((d) => [d.id, d]));

  const flagships: Tour[] = FLAGSHIP_TOURS.map((seed) => {
    const destination = byId.get(seed.destinationId);
    if (!destination) throw new Error(`Unknown destination ${seed.destinationId}`);
    return {
      id: seed.id,
      slug: seed.slug,
      title: L(...seed.title),
      summary: L(...seed.summary),
      destinationId: seed.destinationId,
      destinationIds: seed.destinationIds,
      style: seed.style,
      groupType: seed.groupType,
      activityLevel: seed.activityLevel,
      languages: seed.languages,
      startCity: L(...seed.startCity),
      endCity: L(...seed.endCity),
      durationDays: seed.durationDays,
      durationNights: seed.durationDays - 1,
      maxTravelersPerBooking: seed.maxTravelersPerBooking,
      signature: seed.signature,
      published: true,
      basePriceCents: seed.basePriceCents,
      childPercent: 65,
      infantPercent: 15,
      singleSupplementCents: Math.round(seed.basePriceCents * 0.22),
      discountPercent: seed.discountPercent,
      depositPercent: seed.depositPercent,
      highlights: seed.highlights.map(([en, fa]) => L(en, fa)),
      itinerary: seed.days.map((day, index) => ({
        day: index + 1,
        title: L(...day.title),
        description: L(...day.description),
        stops: day.stops.map((stop) => ({ name: L(...stop.name), lat: stop.lat, lng: stop.lng })),
        meals: day.meals,
        stayId: null,
        image: dayImage(seed.destinationId, day.image),
      })),
      inclusions: seed.inclusions.map(([en, fa]) => L(en, fa)),
      exclusions: seed.exclusions.map(([en, fa]) => L(en, fa)),
      designerNote: L(...seed.designerNote),
      designerId: seed.designerId,
      images: [
        `dest-${seed.destinationId}-cover`,
        `dest-${seed.destinationId}-1`,
        `dest-${seed.destinationId}-2`,
        `dest-${seed.destinationId}-3`,
      ],
      createdAt: new Date(Date.UTC(2025, 0, 15)).toISOString(),
      ratingAvg: 0,
      ratingCount: 0,
      badges: seed.badges,
    };
  });

  return [...flagships, ...generateTours(destinations, flagships.length)];
}

const STYLE_COPY: Record<Tour["style"], [string, string]> = {
  adventure: ["Adventure", "ماجراجویی"],
  cultural: ["Cultural", "فرهنگی"],
  beach: ["Beach", "ساحلی"],
  honeymoon: ["Honeymoon", "ماه‌عسل"],
  wildlife: ["Wildlife", "حیات وحش"],
  family: ["Family", "خانوادگی"],
  wellness: ["Wellness", "سلامت"],
  luxury: ["Luxury", "لوکس"],
};

/** 36 further tours, generated deterministically from the destination list. */
function generateTours(destinations: Destination[], startIndex: number): Tour[] {
  faker.seed(SEED);
  const styles = Object.keys(STYLE_COPY) as (keyof typeof STYLE_COPY)[];
  const groups = ["small-group", "private", "family"] as const;
  const durations = [3, 4, 5, 6, 7, 9, 11, 13, 16];
  const out: Tour[] = [];

  for (let index = 0; index < 36; index += 1) {
    const destination = destinations[(index * 7 + 3) % destinations.length];
    const style = styles[index % styles.length];
    const groupType = groups[index % groups.length];
    const durationDays = durations[index % durations.length];
    const [styleEn, styleFa] = STYLE_COPY[style];
    const perDay = faker.number.int({ min: 18000, max: 62000 });
    const basePriceCents = Math.round((durationDays * perDay) / 500) * 500;
    const n = startIndex + index + 1;

    out.push({
      id: `tour-generated-${n}`,
      slug: `${destination.slug}-${style}-${durationDays}-days-${n}`,
      title: L(
        `${destination.name.en}: ${styleEn} in ${durationDays} Days`,
        `${destination.name.fa}: ${styleFa} در ${durationDays} روز`,
      ),
      summary: L(
        `A ${durationDays}-day ${styleEn.toLowerCase()} journey through ${destination.name.en}.`,
        `سفری ${durationDays} روزه و ${styleFa} در ${destination.name.fa}.`,
      ),
      destinationId: destination.id,
      destinationIds: [destination.id],
      style,
      groupType,
      activityLevel: faker.number.int({ min: 1, max: 4 }),
      languages: ["en", "fa"],
      startCity: destination.name,
      endCity: destination.name,
      durationDays,
      durationNights: durationDays - 1,
      maxTravelersPerBooking: faker.number.int({ min: 6, max: 16 }),
      signature: index % 7 === 0,
      published: index % 11 !== 0,
      basePriceCents,
      childPercent: 65,
      infantPercent: 15,
      singleSupplementCents: Math.round(basePriceCents * 0.22),
      discountPercent: index % 4 === 0 ? faker.number.int({ min: 5, max: 20 }) : 0,
      depositPercent: 20,
      highlights: [
        L(`Three nights in ${destination.name.en}`, `سه شب در ${destination.name.fa}`),
        L("A local guide throughout", "راهنمای محلی در تمام مسیر"),
        L("Daily breakfast included", "صبحانهٔ روزانه شامل"),
      ],
      itinerary: Array.from({ length: durationDays }, (_, dayIndex) => ({
        day: dayIndex + 1,
        title: L(
          dayIndex === 0 ? `Arrive in ${destination.name.en}` : `Day ${dayIndex + 1}`,
          dayIndex === 0 ? `ورود به ${destination.name.fa}` : `روز ${dayIndex + 1}`,
        ),
        description: L(
          dayIndex === 0
            ? `Transfer in, settle, and a short orientation walk in ${destination.name.en}.`
            : `A full day exploring ${destination.name.en} with your guide.`,
          dayIndex === 0
            ? `انتقال، اسکان و پیاده‌روی کوتاه آشنایی در ${destination.name.fa}.`
            : `روزی کامل گشت‌وگذار در ${destination.name.fa} با راهنما.`,
        ),
        stops: [
          {
            name: destination.name,
            lat: destination.lat + (dayIndex % 3) * 0.01,
            lng: destination.lng + (dayIndex % 3) * 0.01,
          },
        ],
        meals: dayIndex === 0 ? (["dinner"] as ("dinner")[]) : (["breakfast"] as ("breakfast")[]),
        stayId: null,
        image: destination.images[1 + (dayIndex % 5)],
      })),
      inclusions: [
        L("Accommodation", "اقامت"),
        L("Daily breakfast", "صبحانهٔ روزانه"),
        L("Local guide", "راهنمای محلی"),
      ],
      exclusions: [
        L("International flights", "پروازهای بین‌المللی"),
        L("Travel insurance", "بیمهٔ سفر"),
      ],
      designerNote: L(
        `We have run this route in ${destination.name.en} for several seasons and know where the quiet hours are.`,
        `این مسیر را در ${destination.name.fa} چند فصل اجرا کرده‌ایم و می‌دانیم ساعت‌های آرام کجاست.`,
      ),
      designerId: index % 2 === 0 ? "staff-daniel" : "staff-mahsa",
      images: [
        destination.images[0],
        destination.images[1],
        destination.images[2],
        destination.images[3],
      ],
      createdAt: new Date(Date.UTC(2025, 2 + (index % 8), 1 + (index % 27))).toISOString(),
      ratingAvg: 0,
      ratingCount: 0,
      badges: index % 5 === 0 ? ["best-seller"] : [],
    });
  }
  return out;
}

/** Departures across the next 12 months with a coherent sold/held split. */
export function buildDepartures(tours: Tour[]): Departure[] {
  faker.seed(SEED + 1);
  const base = today();
  const horizon = addDays(base, 365).getTime();
  const out: Departure[] = [];

  for (const tour of tours) {
    if (!tour.published) continue;
    const count = faker.number.int({ min: 8, max: 16 });
    const offset = faker.number.int({ min: 5, max: 40 });
    let cursor = offset;
    for (let i = 0; i < count; i += 1) {
      cursor += faker.number.int({ min: 12, max: 34 });
      const start = addDays(base, cursor);
      if (start.getTime() > horizon) break;
      const capacity = faker.number.int({ min: 8, max: 24 });
      const sold = Math.round(capacity * faker.number.float({ min: 0, max: 1 }));
      const held = Math.min(capacity - sold, faker.number.int({ min: 0, max: 3 }));
      const remaining = capacity - sold - held;
      const status: Departure["status"] =
        remaining === 0
          ? faker.datatype.boolean()
            ? "sold-out"
            : "waitlist"
          : remaining <= 3
            ? "few-seats"
            : sold >= 4
              ? "guaranteed"
              : "on-request";
      out.push({
        id: `dep-${tour.slug}-${isoDate(start)}`,
        tourId: tour.id,
        startDate: isoDate(start),
        capacity,
        sold,
        held,
        waitlist: remaining === 0 ? faker.number.int({ min: 0, max: 4 }) : 0,
        priceCents: i % 4 === 0 ? Math.round((tour.basePriceCents * 1.08) / 100) * 100 : null,
        status,
        guideId: null,
      });
    }
  }
  return out;
}
