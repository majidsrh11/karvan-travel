import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { TourCard } from "@/components/site/tour-card";
import { api } from "@/lib/api/client";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const destination = await api.destinations.bySlug(slug);
  if (!destination) return { title: "Destination not found" };
  return {
    title: locale === "fa" ? destination.name.fa : destination.name.en,
    description: locale === "fa" ? destination.summary.fa : destination.summary.en,
  };
}

export function generateStaticParams() {
  // Cache Components requires at least one result; the seeded destinations are
  // prerendered, and any added later still resolve dynamically.
  return getDatabase().destinations.slice(0, 8).map((destination) => ({ slug: destination.slug }));
}

const MONTH_LABELS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_LABELS_FA = ["فرو", "ارد", "خرد", "تیر", "مرد", "شهر", "مهر", "آبا", "آذر", "دی", "بهم", "اسف"];

/** Destination detail (brief §8.4): cinematic hero, facts, climate chart, tours. */
export default async function DestinationDetailPage({
  params,
}: PageProps<"/[locale]/destinations/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const destination = await api.destinations.bySlug(slug);
  if (!destination) notFound();

  const t = await getTranslations("destinations");
  const fa = locale === "fa";
  const tours = await api.destinations.tours(destination.id);
  const name = fa ? destination.name.fa : destination.name.en;
  const labels = fa ? MONTH_LABELS_FA : MONTH_LABELS_EN;

  const maxTemp = Math.max(...destination.climate.map((month) => month.tempC));
  const minTemp = Math.min(...destination.climate.map((month) => month.tempC));

  return (
    <>
      {/* Cinematic hero */}
      <section className="relative isolate flex min-h-[52vh] items-end overflow-hidden bg-night text-night-foreground">
        <div className="absolute inset-0 -z-10">
          <KarvanImage id={destination.images[0]} locale={locale} fill priority sizes="100vw" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,17,24,0.15)_0%,rgba(8,17,24,0.55)_55%,rgba(8,17,24,0.92)_100%)]" />
        </div>
        <div className="mx-auto w-full max-w-[1320px] px-4 pb-12 pt-32 sm:px-6">
          <p className="text-overline text-accent">
            {fa ? destination.country.fa : destination.country.en}
          </p>
          <h1 className="mt-2 font-display text-display-2xl">{name}</h1>
          <p className="mt-3 max-w-2xl text-night-foreground/80">
            {fa ? destination.summary.fa : destination.summary.en}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1320px] px-4 py-14 sm:px-6">
        {/* Quick facts */}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: t("currency"), value: destination.currency },
            { label: t("language"), value: fa ? destination.language.fa : destination.language.en },
            { label: t("timezone"), value: destination.timezone },
            { label: t("bestMonths"), value: destination.bestMonths.join(", ") },
          ].map((fact) => (
            <div key={fact.label} className="rounded-[var(--radius-control)] border border-border bg-card px-4 py-3">
              <dt className="text-overline text-muted-foreground">{fact.label}</dt>
              <dd className="mt-1 font-sans text-sm font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 rounded-[var(--radius-control)] border border-border bg-primary-soft px-4 py-3">
          <p className="text-overline text-primary">{t("visa")}</p>
          <p className="mt-1 font-sans text-sm">
            {fa ? destination.visaNote.fa : destination.visaNote.en}
          </p>
        </div>

        {/* Climate chart — real numbers from the seed, no fake data */}
        <section className="mt-14">
          <h2 className="font-display text-2xl">{t("climate")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("climateNote")}</p>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse">
              <caption className="sr-only">{t("climate")}</caption>
              <thead>
                <tr>
                  {destination.climate.map((month, index) => (
                    <th key={month.month} scope="col" className="pb-2 text-center font-sans text-[11px] font-medium text-muted-foreground">
                      {labels[index]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {destination.climate.map((month) => {
                    const height = 8 + ((month.tempC - minTemp) / Math.max(1, maxTemp - minTemp)) * 64;
                    return (
                      <td key={month.month} className="px-0.5 align-bottom">
                        <div className="flex flex-col items-center gap-1">
                          <span className="font-sans text-[10px] text-muted-foreground tabular">
                            {month.tempC}°
                          </span>
                          <div
                            className="w-full rounded-t bg-primary/75"
                            style={{ height }}
                            title={`${month.tempC}°C · ${month.rainMm}mm`}
                          />
                          <span className="font-sans text-[10px] text-muted-foreground tabular">
                            {month.rainMm}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-primary/75" aria-hidden="true" />
              {fa ? "بیشینهٔ دما (°C)" : "Average high (°C)"}
            </span>
            <span>
              {fa ? "عدد پایین: بارش (mm)" : "Lower number: rainfall (mm)"}
            </span>
          </div>
        </section>

        {/* Gallery */}
        {destination.images.length > 1 ? (
          <section className="mt-14">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {destination.images.slice(1, 6).map((image) => (
                <div key={image} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-muted">
                  <KarvanImage id={image} locale={locale} fill sizes="33vw" />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Tours in this destination */}
        <section className="mt-16">
          <SectionHeading title={t("toursIn", { name })} />
          {tours.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">
              {fa ? "هنوز توری برای این مقصد نداریم." : "No tours here yet."}
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tours.slice(0, 6).map((tour) => (
                <TourCard key={tour.id} tour={tour} locale={locale} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export { PageHero };
