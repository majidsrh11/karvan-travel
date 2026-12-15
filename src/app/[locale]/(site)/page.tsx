import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem, CountUp } from "@/components/motion/primitives";
import { RouteLine } from "@/components/motion/route-line";
import { api } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";

/**
 * Home page — Phase 3 edition. The full 15-section composition from brief §8.1
 * lands in Phase 4; this version exists so the shell can be seen, measured and
 * screenshot-tested with real seeded content rather than lorem ipsum.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const tc = await getTranslations("common");

  const [{ items: tours }, destinations, journal] = await Promise.all([
    api.tours.list({ pageSize: 3, sort: "recommended" }),
    api.destinations.list(),
    api.journal.list(3),
  ]);

  const hero = destinations.slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-night text-night-foreground">
        <div className="absolute inset-0 -z-10">
          <KarvanImage
            id="hero-1"
            locale={locale}
            priority
            sizes="100vw"
            className="size-full"
            fill
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,17,24,0.25)_0%,rgba(8,17,24,0.72)_55%,rgba(8,17,24,0.95)_100%)]" />
        </div>

        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 pb-24 pt-40 sm:px-6 sm:pt-48">
          <p className="text-overline text-accent">{t("overline")}</p>
          <h1 className="max-w-3xl font-display text-display-2xl">{t("title")}</h1>
          <p className="max-w-xl text-lg text-night-foreground/80">{t("subtitle")}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/tours">
              <Button size="lg">{tc("brand") === "کاروان" ? "دیدن تورها" : "Browse tours"}</Button>
            </Link>
            <Link href="/plan-a-trip">
              <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10">
                {locale === "fa" ? "طراحی سفر" : "Plan a trip"}
              </Button>
            </Link>
          </div>

          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 text-sm text-night-foreground/75">
            <div>
              <dt className="text-overline text-night-foreground/45">
                {locale === "fa" ? "مسافر" : "Travellers"}
              </dt>
              <dd className="font-display text-2xl text-night-foreground">
                <CountUp to={12480} suffix="+" />
              </dd>
            </div>
            <div>
              <dt className="text-overline text-night-foreground/45">
                {locale === "fa" ? "امتیاز" : "Rating"}
              </dt>
              <dd className="font-display text-2xl text-night-foreground">
                <CountUp to={4.9} decimals={1} />
              </dd>
            </div>
            <div>
              <dt className="text-overline text-night-foreground/45">
                {locale === "fa" ? "مقصد" : "Destinations"}
              </dt>
              <dd className="font-display text-2xl text-night-foreground">
                <CountUp to={destinations.length} />
              </dd>
            </div>
          </dl>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-10 -z-10 opacity-40">
          <RouteLine className="h-32" />
        </div>
      </section>

      {/* Trending tours — proves the data layer */}
      <section className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-overline text-primary">
              {locale === "fa" ? "پیشنهاد کاروان" : "Karvan picks"}
            </p>
            <h2 className="mt-2 font-display text-display-lg">
              {locale === "fa" ? "تورهای شاخص" : "Signature journeys"}
            </h2>
          </div>
          <Link href="/tours" className="font-sans text-sm font-semibold text-primary hover:underline">
            {locale === "fa" ? "همهٔ تورها →" : "All tours →"}
          </Link>
        </div>

        <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tours.map((tour) => (
            <StaggerItem key={tour.id}>
              <article className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm transition-[transform,box-shadow] duration-[var(--duration-2)] hover:-translate-y-1 hover:shadow-lg">
                <Link href={`/tours/${tour.slug}`} className="block">
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    <KarvanImage
                      id={tour.images[0]}
                      locale={locale}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="transition-transform duration-[var(--duration-3)] group-hover:scale-[1.03]"
                    />
                  </div>
                </Link>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <p className="text-overline text-muted-foreground">
                    {tour.durationDays} {locale === "fa" ? "روز" : "days"} ·{" "}
                    {tour.ratingAvg.toFixed(1)} ★ ({tour.ratingCount})
                  </p>
                  <h3 className="font-display text-xl leading-tight">
                    <Link href={`/tours/${tour.slug}`} className="hover:underline">
                      {locale === "fa" ? tour.title.fa : tour.title.en}
                    </Link>
                  </h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {locale === "fa" ? tour.summary.fa : tour.summary.en}
                  </p>
                  <div className="mt-auto flex items-end justify-between pt-2">
                    <p className="font-display text-lg tabular">
                      {formatPrice(tour.basePriceCents, { locale })}
                    </p>
                    <Link href={`/tours/${tour.slug}`}>
                      <Button size="sm" variant="soft">
                        {locale === "fa" ? "جزئیات" : "View details"}
                      </Button>
                    </Link>
                  </div>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Destination explorer teaser */}
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6">
          <Reveal className="mb-8">
            <p className="text-overline text-primary">
              {locale === "fa" ? "کجا برویم" : "Where to"}
            </p>
            <h2 className="mt-2 font-display text-display-lg">
              {locale === "fa" ? "از کیوتو تا اصفهان" : "From Kyoto to Isfahan"}
            </h2>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {hero.map((destination) => (
              <Link
                key={destination.id}
                href={`/destinations/${destination.slug}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-[var(--radius-media)] bg-muted"
              >
                <KarvanImage
                  id={destination.images[0]}
                  locale={locale}
                  fill
                  sizes="(max-width: 640px) 50vw, 16vw"
                  className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(8,17,24,0.85)_100%)]" />
                <div className="absolute inset-x-3 bottom-3 text-white">
                  <p className="font-display text-lg leading-tight">
                    {locale === "fa" ? destination.name.fa : destination.name.en}
                  </p>
                  <p className="text-[11px] text-white/70">
                    {locale === "fa" ? destination.country.fa : destination.country.en}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Journal teaser */}
      <section className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-overline text-primary">
              {locale === "fa" ? "مجله" : "Journal"}
            </p>
            <h2 className="mt-2 font-display text-display-lg">
              {locale === "fa" ? "نامه‌هایی از راه" : "Letters from the road"}
            </h2>
          </div>
          <Link href="/journal" className="font-sans text-sm font-semibold text-primary hover:underline">
            {locale === "fa" ? "همهٔ نوشته‌ها →" : "All stories →"}
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {journal.map((post) => (
            <article key={post.id} className="flex flex-col gap-3">
              <Link href={`/journal/${post.slug}`} className="block overflow-hidden rounded-[var(--radius-card)]">
                <div className="relative aspect-[16/10] bg-muted">
                  <KarvanImage id={post.coverImage} locale={locale} fill sizes="33vw" />
                </div>
              </Link>
              <p className="text-overline text-muted-foreground">
                {post.category} · {post.readMinutes} min
              </p>
              <h3 className="font-display text-xl leading-tight">
                <Link href={`/journal/${post.slug}`} className="hover:underline">
                  {locale === "fa" ? post.title.fa : post.title.en}
                </Link>
              </h3>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
