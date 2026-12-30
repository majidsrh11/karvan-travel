import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { TourCard } from "@/components/site/tour-card";
import { getDatabase } from "@/lib/mock/db";
import { api } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "deals" });
  return { title: t("title"), description: t("lede") };
}

/**
 * Deals (brief §8.6). Coupons come from the seeded database with their real
 * dates and minimum spend, and the tour grid is filtered to tours that actually
 * carry a discount — so the page can never contradict itself.
 */
export default async function DealsPage({ params }: PageProps<"/[locale]/deals">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("deals");
  const fa = locale === "fa";

  const db = getDatabase();
  const coupons = db.coupons.filter((coupon) => coupon.active);
  const discounted = await api.tours.list({ pageSize: 40, sort: "recommended" });
  const withDeal = discounted.items.filter((tour) => tour.discountPercent > 0);

  return (
    <>
      <PageHero
        overline={fa ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-20 sm:px-6">
        {coupons.length === 0 ? (
          <p className="font-sans text-sm text-muted-foreground">{t("noDeals")}</p>
        ) : (
          <div className="mb-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className="ticket relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-sm"
              >
                {coupon.featured ? (
                  <p className="text-overline text-accent-ink">{t("featured")}</p>
                ) : null}
                <p className="mt-1 font-display text-2xl leading-tight">
                  {fa ? coupon.description.fa : coupon.description.en}
                </p>
                <dl className="mt-3 space-y-1 font-sans text-xs text-muted-foreground">
                  <div className="flex justify-between gap-2">
                    <dt>{t("minSpend")}</dt>
                    <dd className="tabular">{formatPrice(coupon.minSpendCents, { locale })}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>{t("ends")}</dt>
                    <dd className="tabular">{formatDate(coupon.endsAt.slice(0, 10), locale, { style: "short" })}</dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-[var(--radius-control)] border border-dashed border-primary/40 bg-primary-soft px-3 py-2 text-center">
                  <p className="text-overline text-primary">{t("code")}</p>
                  <p className="font-mono text-lg font-semibold tracking-wide" dir="ltr">
                    {coupon.code}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <SectionHeading title={fa ? "تورهای تخفیف‌دار" : "Tours on offer"} />
        {withDeal.length === 0 ? (
          <p className="font-sans text-sm text-muted-foreground">{t("noDeals")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {withDeal.map((tour) => (
              <TourCard key={tour.id} tour={tour} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
