import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { TourFilters, TourToolbar, type FilterState } from "@/components/site/tour-filters";
import { TourResults } from "@/components/site/tour-results";
import { RecentlyViewedRail } from "@/components/site/recently-viewed-rail";
import { api } from "@/lib/api/client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tours" });
  return { title: t("title"), description: t("lede") };
}

/**
 * Reads `searchParams` for the filters, which Cache Components treats as
 * request-time data; `instant = false` is Next's documented escape hatch for a
 * page that must block (the alternative would break shareable filtered URLs).
 */
export const instant = false;

function readFilters(searchParams: Record<string, string | string[] | undefined>): FilterState {
  const one = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const number = (key: string) => {
    const value = one(key);
    const parsed = value ? Number(value) : Number.NaN;
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  return {
    destinationId: one("destinationId"),
    style: one("style"),
    groupType: one("groupType"),
    signature: one("signature") === "true" ? true : undefined,
    maxPrice: number("maxPrice"),
    minDays: number("minDays"),
    maxDays: number("maxDays"),
    sort: one("sort"),
  };
}

/**
 * Tours listing (brief §8.2). Filters, sort and view mode live in the query
 * string so a filtered view is shareable and survives a refresh. The page renders
 * the first batch for search engines; the client appends the rest.
 */
export default async function ToursPage({
  params,
  searchParams,
}: PageProps<"/[locale]/tours">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("tours");
  const fa = locale === "fa";
  const resolvedSearch = (await searchParams) as Record<string, string | string[] | undefined>;
  const filters = readFilters(resolvedSearch);

  const [page, destinations] = await Promise.all([
    api.tours.list({
      destinationId: filters.destinationId,
      style: filters.style as never,
      groupType: filters.groupType as never,
      signature: filters.signature,
      maxPriceCents: filters.maxPrice,
      minDays: filters.minDays,
      maxDays: filters.maxDays,
      sort: (filters.sort as never) ?? "recommended",
      pageSize: 200,
    }),
    api.destinations.list(),
  ]);

  return (
    <>
      <PageHero
        overline={fa ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[
          { label: fa ? "خانه" : "Home", href: "/" },
          { label: t("breadcrumb") },
        ]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-20 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <TourFilters
            initial={filters}
            total={page.total}
            prices={page.items.map((tour) => tour.basePriceCents)}
          />

          <div>
            <TourToolbar initial={filters} total={page.total} />
            <TourResults
              initialTours={page.items.slice(0, 9)}
              allTours={page.items}
              destinations={destinations}
              locale={locale}
            />
          </div>
        </div>
      </div>
      <RecentlyViewedRail locale={locale} />
    </>
  );
}
