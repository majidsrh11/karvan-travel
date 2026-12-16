import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { TourCard } from "@/components/site/tour-card";
import { api } from "@/lib/api/client";
import type { TravelStyle } from "@/lib/schemas";

const STYLES: TravelStyle[] = [
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
];

const COPY: Record<TravelStyle, { en: string; fa: string }> = {
  adventure: {
    en: "Long days, real altitude, and the kind of tired that feels earned.",
    fa: "روزهای بلند، ارتفاع واقعی و خستگی‌ای که به دست آمده.",
  },
  cultural: {
    en: "Temples, workshops and the people who keep them going.",
    fa: "معابد، کارگاه‌ها و کسانی که آن‌ها را زنده نگه می‌دارند.",
  },
  beach: {
    en: "Water you can see your feet in, and very little on the calendar.",
    fa: "آبی که پاهایتان را در آن می‌بینید و تقویمی تقریباً خالی.",
  },
  honeymoon: {
    en: "Slow mornings, one planned thing a day, and no group.",
    fa: "صبح‌های آرام، روزی یک برنامه و بدون گروه.",
  },
  wildlife: {
    en: "First light, long lenses, and guides who know the ground.",
    fa: "نخستین نور، لنزهای بلند و راهنمایانی که زمین را می‌شناسند.",
  },
  family: {
    en: "Short transfers, early dinners, and something for every age.",
    fa: "جابه‌جایی کوتاه، شام زود و چیزی برای هر سن.",
  },
  wellness: {
    en: "Hot water, quiet rooms, and nobody expecting you anywhere.",
    fa: "آب گرم، اتاق‌های آرام و کسی که انتظار شما را ندارد.",
  },
  luxury: {
    en: "The best room in the house, and a driver who is never late.",
    fa: "بهترین اتاق و راننده‌ای که هرگز دیر نمی‌رسد.",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!STYLES.includes(slug as TravelStyle)) return { title: "Style not found" };
  const t = await getTranslations({ locale, namespace: "travelStyles" });
  return { title: `${t("title")} · ${slug}` };
}

export function generateStaticParams() {
  // Cache Components requires at least one result here as well.
  return ["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"].map(
    (slug) => ({ slug }),
  );
}

/** Travel style landing (brief §8.5): editorial page per style. */
export default async function TravelStylePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  if (!STYLES.includes(slug as TravelStyle)) notFound();
  const style = slug as TravelStyle;

  const t = await getTranslations("travelStyles");
  const tn = await getTranslations("nav");
  const fa = locale === "fa";

  const page = await api.tours.list({ style, pageSize: 9 });

  return (
    <>
      <section className="relative isolate flex min-h-[46vh] items-end overflow-hidden bg-night text-night-foreground">
        <div className="absolute inset-0 -z-10">
          <KarvanImage id={`style-${style}`} locale={locale} fill priority sizes="100vw" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,17,24,0.2)_0%,rgba(8,17,24,0.6)_55%,rgba(8,17,24,0.94)_100%)]" />
        </div>
        <div className="mx-auto w-full max-w-[1320px] px-4 pb-12 pt-32 sm:px-6">
          <p className="text-overline text-accent">{t("title")}</p>
          <h1 className="mt-2 font-display text-display-2xl">
            {tn(`styles.${style}` as never)}
          </h1>
          <p className="mt-3 max-w-2xl text-night-foreground/85">
            {fa ? COPY[style].fa : COPY[style].en}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1320px] px-4 py-14 sm:px-6">
        <div className="mb-12 grid gap-4 sm:grid-cols-3">
          {[
            { label: fa ? "ریتم" : "Pace", value: style === "wellness" || style === "beach" ? (fa ? "آرام" : "Slow") : fa ? "متوسط" : "Steady" },
            { label: fa ? "گروه" : "Group", value: style === "honeymoon" || style === "luxury" ? (fa ? "خصوصی" : "Private") : fa ? "کوچک" : "Small" },
            { label: fa ? "تعداد تور" : "Tours", value: String(page.total) },
          ].map((item) => (
            <div key={item.label} className="rounded-[var(--radius-control)] border border-border bg-card px-4 py-3">
              <p className="text-overline text-muted-foreground">{item.label}</p>
              <p className="mt-1 font-sans text-sm font-medium">{item.value}</p>
            </div>
          ))}
        </div>

        <SectionHeading title={t("tours")} />
        {page.items.length === 0 ? (
          <p className="font-sans text-sm text-muted-foreground">
            {fa ? "هنوز توری در این سبک نداریم." : "No tours in this style yet."}
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {page.items.map((tour) => (
              <TourCard key={tour.id} tour={tour} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export { PageHero };
