import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Star, Check, X, Utensils, Sparkles } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { BookingWidget } from "@/components/site/booking-widget";
import { TourCard } from "@/components/site/tour-card";
import { TourGallery } from "@/components/site/tour-gallery";
import { SectionNav } from "@/components/site/section-nav";
import { ItineraryPanel } from "@/components/site/itinerary-panel";
import { RecentlyViewedRail, RecordTourView } from "@/components/site/recently-viewed-rail";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api/client";
import { aiProvider } from "@/lib/ai";
import { getDatabase } from "@/lib/mock/db";
import { formatDate, formatPrice } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const tour = await api.tours.bySlug(slug);
  if (!tour) return { title: "Tour not found" };
  return {
    title: locale === "fa" ? tour.title.fa : tour.title.en,
    description: locale === "fa" ? tour.summary.fa : tour.summary.en,
  };
}

export function generateStaticParams() {
  // Cache Components requires at least one result; the seeded tours are
  // prerendered, and any added later still resolve dynamically.
  return getDatabase()
    .tours.filter((tour) => tour.published)
    .slice(0, 8)
    .map((tour) => ({ slug: tour.slug }));
}

/** Tour detail — the money page (brief §8.3). */
export default async function TourDetailPage({
  params,
}: PageProps<"/[locale]/tours/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const tour = await api.tours.bySlug(slug);
  if (!tour) notFound();

  const t = await getTranslations("tourDetail");
  const td = await getTranslations("destinations");
  const itiT = await getTranslations("itinerary");
  const galT = await getTranslations("gallery");
  const fa = locale === "fa";

  const [departures, allReviews, similar, destinations] = await Promise.all([
    api.tours.departures(tour.id),
    api.reviews.forTour(tour.id, 200),
    api.tours.similar(tour.id, 3),
    api.destinations.list(),
  ]);
  const reviews = allReviews.slice(0, 6);

  const categoryAverage = (key: keyof (typeof allReviews)[number]["categories"]) =>
    allReviews.length
      ? Math.round(
          (allReviews.reduce((sum, review) => sum + review.categories[key], 0) / allReviews.length) *
            10,
        ) / 10
      : 0;
  const categoryRows = [
    { key: "guide" as const, value: categoryAverage("guide") },
    { key: "accommodation" as const, value: categoryAverage("accommodation") },
    { key: "value" as const, value: categoryAverage("value") },
    { key: "itinerary" as const, value: categoryAverage("itinerary") },
  ];
  const aiSummary = allReviews.length
    ? aiProvider.reviewSummary(
        {
          ratingAvg: tour.ratingAvg,
          ratingCount: tour.ratingCount,
          categories: {
            guide: categoryRows[0].value,
            accommodation: categoryRows[1].value,
            value: categoryRows[2].value,
            itinerary: categoryRows[3].value,
          },
        },
        locale,
      )
    : null;

  const destination = destinations.find((item) => item.id === tour.destinationId);
  const title = fa ? tour.title.fa : tour.title.en;
  const summary = fa ? tour.summary.fa : tour.summary.en;
  const nextDeparture = departures.find((d) => d.status !== "sold-out");

  return (
    <>
      <RecordTourView
        entry={{
          id: tour.id,
          slug: tour.slug,
          title: tour.title,
          href: `/tours/${tour.slug}`,
          image: tour.images[0],
          durationDays: tour.durationDays,
          ratingAvg: tour.ratingAvg,
          ratingCount: tour.ratingCount,
          basePriceCents: tour.basePriceCents,
          discountPercent: tour.discountPercent,
        }}
      />
      {/* Gallery: 1 large + 3 small, with a fullscreen lightbox (brief §8.3) */}
      <section className="mx-auto w-full max-w-[1320px] px-4 pt-6 sm:px-6">
        <TourGallery
          images={tour.images}
          locale={locale}
          showAllLabel={galT("showAll")}
        />
      </section>

      <PageHero
        overline={destination ? (fa ? destination.country.fa : destination.country.en) : undefined}
        title={title}
        lede={summary}
        breadcrumb={[
          { label: fa ? "خانه" : "Home", href: "/" },
          { label: fa ? "تورها" : "Tours", href: "/tours" },
          { label: title },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {tour.signature ? <Badge variant="accent">Signature</Badge> : null}
            <span className="inline-flex items-center gap-1 font-sans text-sm">
              <Star className="size-4 fill-accent text-accent" aria-hidden="true" />
              {tour.ratingAvg.toFixed(1)} ({tour.ratingCount})
            </span>
            <span className="font-sans text-sm text-muted-foreground">
              {t("days", { count: tour.durationDays })}
            </span>
          </div>
        }
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-20 sm:px-6">
        <SectionNav
          items={[
            { id: "overview", label: t("overview") },
            { id: "itinerary", label: t("itinerary") },
            { id: "inclusions", label: t("inclusions") },
            { id: "reviews", label: t("reviews") },
            { id: "departures", label: t("departures") },
          ]}
        />
      </div>

      <div className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 pb-20 sm:px-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-14">
          {/* Key facts */}
          <section id="overview" aria-labelledby="overview-heading">
            <h2 id="overview-heading" className="sr-only">
              {t("overview")}
            </h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: fa ? "مدت" : "Duration", value: t("days", { count: tour.durationDays }) },
              { label: fa ? "گروه" : "Group", value: fa ? `${tour.maxTravelersPerBooking} نفر` : `max ${tour.maxTravelersPerBooking}` },
              { label: fa ? "سطح فعالیت" : "Activity", value: `${tour.activityLevel}/5` },
              { label: fa ? "شروع" : "Starts", value: fa ? tour.startCity.fa : tour.startCity.en },
            ].map((fact) => (
              <div key={fact.label} className="rounded-[var(--radius-control)] border border-border bg-card px-4 py-3">
                <dt className="text-overline text-muted-foreground">{fact.label}</dt>
                <dd className="mt-1 font-sans text-sm font-medium">{fact.value}</dd>
              </div>
            ))}
            </dl>
          </section>

          {/* Highlights */}
          <section aria-labelledby="highlights">
            <h2 id="highlights" className="font-display text-2xl">
              {t("highlights")}
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {tour.highlights.map((highlight) => (
                <li key={highlight.en} className="flex gap-2 font-sans text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  {fa ? highlight.fa : highlight.en}
                </li>
              ))}
            </ul>
          </section>

          {/* Itinerary */}
          <section aria-labelledby="itinerary">
            <h2 id="itinerary" className="font-display text-2xl">
              {t("itinerary")}
            </h2>
            <div className="mt-4">
              <ItineraryPanel
                days={tour.itinerary}
                title={title}
                locale={locale}
                pdfHref={`/api/itinerary/${tour.slug}?locale=${locale}`}
                labels={{
                  download: itiT("download"),
                  print: itiT("print"),
                  hint: itiT("hint"),
                  heading: itiT("heading"),
                  day: itiT("day"),
                  route: itiT("route"),
                  selectDay: itiT("selectDay"),
                }}
              />
            </div>
            <ol className="mt-6 flex flex-col gap-3">
              {tour.itinerary.map((day) => (
                <li
                  key={day.day}
                  className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-card p-4 sm:flex-row sm:gap-4"
                >
                  <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-muted sm:aspect-square sm:w-32">
                    <KarvanImage id={day.image} locale={locale} fill sizes="128px" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-overline text-primary">
                      {t("day", { number: day.day })}
                    </p>
                    <h3 className="font-display text-lg leading-tight">
                      {fa ? day.title.fa : day.title.en}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {fa ? day.description.fa : day.description.en}
                    </p>
                    {day.meals.length > 0 ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Utensils className="size-3" aria-hidden="true" />
                        {day.meals.map((meal) => (fa ? { breakfast: "صبحانه", lunch: "ناهار", dinner: "شام" }[meal] : meal)).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Inclusions / exclusions */}
          <section aria-labelledby="inclusions" className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2 id="inclusions" className="font-display text-2xl">
                {t("inclusions")}
              </h2>
              <ul className="mt-3 flex flex-col gap-1.5">
                {tour.inclusions.map((item) => (
                  <li key={item.en} className="flex gap-2 font-sans text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {fa ? item.fa : item.en}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-display text-2xl">{t("excluded")}</h2>
              <ul className="mt-3 flex flex-col gap-1.5">
                {tour.exclusions.map((item) => (
                  <li key={item.en} className="flex gap-2 font-sans text-sm text-muted-foreground">
                    <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                    {fa ? item.fa : item.en}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Designer's note */}
          <section className="rounded-[var(--radius-card)] border border-border bg-primary-soft p-5">
            <p className="text-overline text-primary">{t("designerNote")}</p>
            <p className="mt-2 font-display text-xl leading-snug">
              “{fa ? tour.designerNote.fa : tour.designerNote.en}”
            </p>
          </section>

          {/* Reviews */}
          <section aria-labelledby="reviews">
            <h2 id="reviews" className="font-display text-2xl">
              {t("reviews")}
            </h2>
            <div className="mt-3 flex flex-col gap-3">
              {reviews.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">
                  {fa ? "هنوز نظری ثبت نشده." : "No reviews yet."}
                </p>
              ) : (
                <>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                      <div className="flex items-baseline gap-2">
                        <p className="font-display text-4xl tabular">{tour.ratingAvg.toFixed(1)}</p>
                        <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${tour.ratingAvg.toFixed(1)} / 5`}>
                          {Array.from({ length: 5 }, (_, index) => (
                            <Star
                              key={index}
                              className={
                                index < Math.round(tour.ratingAvg)
                                  ? "size-4 fill-accent text-accent"
                                  : "size-4 text-border"
                              }
                              aria-hidden="true"
                            />
                          ))}
                        </span>
                      </div>
                      <p className="mt-1 font-sans text-xs text-muted-foreground">
                        {t("reviewsCount", { count: tour.ratingCount })}
                      </p>
                      {aiSummary ? (
                        <div className="mt-4 rounded-[var(--radius-control)] border border-primary/25 bg-primary-soft/60 p-3">
                          <p className="flex items-center gap-1.5 font-sans text-xs font-semibold text-primary">
                            <Sparkles className="size-3.5" aria-hidden="true" />
                            {t("aiSummary")}
                          </p>
                          <p className="mt-1.5 font-sans text-sm leading-relaxed">{aiSummary}</p>
                          <p className="mt-1.5 font-sans text-[10px] text-muted-foreground">
                            {t("aiSummaryNote")}
                          </p>
                        </div>
                      ) : null}
                    </div>
                    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                      <p className="text-overline text-muted-foreground">{t("categoryScores")}</p>
                      <ul className="mt-4 flex flex-col gap-3">
                        {categoryRows.map((row) => (
                          <li key={row.key} className="flex items-center gap-3 font-sans text-xs">
                            <span className="w-28 text-muted-foreground">{t(row.key)}</span>
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                              <span
                                className="block h-full bg-primary"
                                style={{ width: `${(row.value / 5) * 100}%` }}
                              />
                            </span>
                            <span className="w-8 text-end font-semibold tabular">
                              {row.value.toFixed(1)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {reviews.map((review) => (
                  <article key={review.id} className="rounded-[var(--radius-card)] border border-border bg-card p-4">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${review.rating} of 5`}>
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            className={
                              index < Math.round(review.rating)
                                ? "size-3.5 fill-accent text-accent"
                                : "size-3.5 text-border"
                            }
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <p className="font-sans text-sm font-semibold">{review.title}</p>
                      <span className="text-xs text-muted-foreground">
                        {/* An absolute date, not "3 days ago": relative time needs
                            the current clock, which Cache Components rejects
                            during prerender. */}
                        {formatDate(review.createdAt.slice(0, 10), locale, { style: "short" })}
                      </span>
                    </div>
                    <p className="mt-1.5 font-sans text-sm text-muted-foreground">{review.body}</p>
                  </article>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>

        {/* Sticky booking widget */}
        <div>
          <BookingWidget
            departures={departures}
            basePriceCents={tour.basePriceCents}
            childPercent={tour.childPercent}
            infantPercent={tour.infantPercent}
            depositPercent={tour.depositPercent}
            discountPercent={tour.discountPercent}
          />
          {nextDeparture ? (
            <p className="mt-3 text-center font-sans text-xs text-muted-foreground">
              {fa ? "نزدیک‌ترین حرکت" : "Next departure"}:{" "}
              {formatDate(nextDeparture.startDate, locale, { style: "short" })} ·{" "}
              {formatPrice(nextDeparture.priceCents ?? tour.basePriceCents, { locale })}
            </p>
          ) : null}
        </div>
      </div>

      {/* Similar tours */}
      {similar.length > 0 ? (
        <section className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
          <SectionHeading title={t("similar")} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <TourCard key={item.id} tour={item} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Departures table for scanners. The `id` is what SectionNav links to;
          without it the "Dep dates & prices" anchor lands nowhere. */}
      <section
        id="departures"
        className="mx-auto w-full max-w-[1320px] scroll-mt-24 px-4 pb-24 sm:px-6"
      >
        <SectionHeading title={t("departures")} />
        <div tabIndex={0} className="overflow-x-auto rounded-[var(--radius-card)] border border-border">
          <table className="w-full min-w-[560px] border-collapse font-sans text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">{fa ? "تاریخ" : "Date"}</th>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">{fa ? "وضعیت" : "Status"}</th>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">{fa ? "جا" : "Seats"}</th>
                <th scope="col" className="px-4 py-2.5 text-end font-medium">{fa ? "قیمت" : "Price"}</th>
              </tr>
            </thead>
            <tbody>
              {departures.slice(0, 15).map((departure) => {
                const remaining = departure.capacity - departure.sold - departure.held;
                return (
                  <tr key={departure.id} className="border-t border-border">
                    <td className="px-4 py-2.5 tabular">
                      {formatDate(departure.startDate, locale, { style: "short" })}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-xs">
                        {
                          {
                            guaranteed: t("guaranteed"),
                            "few-seats": t("fewSeats"),
                            "sold-out": t("soldOut"),
                            waitlist: t("waitlist"),
                            "on-request": t("onRequest"),
                          }[departure.status]
                        }
                      </span>
                    </td>
                    <td className="px-4 py-2.5 tabular">{remaining > 0 ? remaining : "—"}</td>
                    <td className="px-4 py-2.5 text-end tabular">
                      {formatPrice(departure.priceCents ?? tour.basePriceCents, { locale })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{td("climateNote")}</p>
      </section>
      <RecentlyViewedRail locale={locale} />
    </>
  );
}
