import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, EmptyState } from "@/components/site/page-hero";
import { TourCard } from "@/components/site/tour-card";
import { TourFilters, TourToolbar, type FilterState } from "@/components/site/tour-filters";
import { api } from "@/lib/api/client";
import { Link } from "@/i18n/navigation";

/**
 * Reads `searchParams` for the filters, which Cache Components treats as
 * request-time data; `instant = false` is Next's documented escape hatch for a
 * page that must block (the alternative would break shareable filtered URLs).
 */
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tours" });
  return { title: t("title"), description: t("lede") };
}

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
 * Tours listing (brief §8.2). Filters, sort and pagination live in the query
 * string, so a filtered view is shareable and survives a refresh. The page is a
 * server component reading the seeded catalog through the service layer.
 */
export default async function ToursPage({
  params,
  searchParams,
}: PageProps<"/[locale]/tours">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("tours");
  const resolvedSearch = (await searchParams) as Record<string, string | string[] | undefined>;
  const filters = readFilters(resolvedSearch);

  const page = await api.tours.list({
    style: filters.style as never,
    groupType: filters.groupType as never,
    signature: filters.signature,
    maxPriceCents: filters.maxPrice,
    minDays: filters.minDays,
    maxDays: filters.maxDays,
    sort: (filters.sort as never) ?? "recommended",
    pageSize: 24,
  });

  return (
    <>
      <PageHero
        overline={locale === "fa" ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: locale === "fa" ? "خانه" : "Home", href: "/" }, { label: t("breadcrumb") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-20 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <TourFilters initial={filters} total={page.total} />

          <div>
            <TourToolbar initial={filters} total={page.total} />

            {page.items.length === 0 ? (
              <EmptyState
                title={t("empty.title")}
                body={t("empty.body")}
                action={
                  <Link
                    href="/tours"
                    className="inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground"
                  >
                    {t("empty.action")}
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {page.items.map((tour, index) => (
                  <TourCard
                    key={tour.id}
                    tour={tour}
                    locale={locale}
                    priority={index < 3}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
