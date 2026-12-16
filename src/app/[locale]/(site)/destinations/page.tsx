import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";
import type { Region } from "@/lib/schemas";
import { cn } from "@/lib/cn";

/**
 * This route reads `searchParams` for the region filter, which Cache Components
 * treats as request-time data. Next's documented escape hatch for a page that
 * genuinely must block is `instant = false`; the alternative (a Suspense
 * boundary around a client-side filter) would change how sharing a filtered
 * URL works, which is worse for a listing page.
 */
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "destinations" });
  return { title: t("title"), description: t("lede") };
}

const REGIONS: Region[] = ["asia", "europe", "mena", "africa", "americas", "oceania"];

/**
 * Destinations index (brief §8.4). Region tabs are links, not client state, so
 * a filtered view is shareable and works without JavaScript. Each card carries
 * the real "from" price computed from the cheapest published tour.
 */
export default async function DestinationsPage({
  params,
  searchParams,
}: PageProps<"/[locale]/destinations">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("destinations");
  const tn = await getTranslations("nav");
  const fa = locale === "fa";
  const resolved = (await searchParams) as Record<string, string | string[] | undefined>;
  const regionParam = Array.isArray(resolved.region) ? resolved.region[0] : resolved.region;
  const activeRegion = REGIONS.includes(regionParam as Region) ? (regionParam as Region) : undefined;

  const [destinations, tours] = await Promise.all([
    api.destinations.list(),
    api.tours.list({ pageSize: 200 }),
  ]);

  const cheapestByDestination = new Map<string, number>();
  for (const tour of tours.items) {
    const current = cheapestByDestination.get(tour.destinationId);
    if (current === undefined || tour.basePriceCents < current) {
      cheapestByDestination.set(tour.destinationId, tour.basePriceCents);
    }
  }

  const visible = activeRegion
    ? destinations.filter((destination) => destination.region === activeRegion)
    : destinations;

  return (
    <>
      <PageHero
        overline={fa ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-20 sm:px-6">
        <nav aria-label={t("title")} className="mb-8 flex flex-wrap gap-1.5">
          <Link
            href="/destinations"
            className={cn(
              "rounded-full border px-3 py-1 font-sans text-xs",
              !activeRegion
                ? "border-primary bg-primary-soft text-primary"
                : "border-border text-muted-foreground hover:border-foreground/30",
            )}
          >
            {fa ? "همه" : "All"}
          </Link>
          {REGIONS.map((region) => (
            <Link
              key={region}
              href={`/destinations?region=${region}`}
              className={cn(
                "rounded-full border px-3 py-1 font-sans text-xs",
                activeRegion === region
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border text-muted-foreground hover:border-foreground/30",
              )}
            >
              {tn(`regions.${region}` as never)}
            </Link>
          ))}
        </nav>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((destination, index) => {
            const from = cheapestByDestination.get(destination.id);
            return (
              <Link
                key={destination.id}
                href={`/destinations/${destination.slug}`}
                className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm transition-[transform,box-shadow] duration-[var(--duration-2)] hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  <KarvanImage
                    id={destination.images[0]}
                    locale={locale}
                    fill
                    priority={index < 4}
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(8,17,24,0.8)_100%)]" />
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <p className="font-display text-xl leading-tight">
                      {fa ? destination.name.fa : destination.name.en}
                    </p>
                    <p className="text-[11px] text-white/75">
                      {fa ? destination.country.fa : destination.country.en}
                    </p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {fa ? destination.summary.fa : destination.summary.en}
                  </p>
                  <div className="mt-auto flex items-end justify-between pt-2">
                    <p className="text-xs text-muted-foreground">
                      {t("bestMonths")}:{" "}
                      <span className="tabular">
                        {destination.bestMonths.map((month) => month).join(", ")}
                      </span>
                    </p>
                    {from !== undefined ? (
                      <p className="font-sans text-sm font-semibold tabular">
                        {t("from", { price: formatPrice(from, { locale }) })}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}

export { SectionHeading };
