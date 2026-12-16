import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { CompareTable } from "@/components/site/compare-table";
import { api } from "@/lib/api/client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "compare" });
  return { title: t("title"), description: t("lede") };
}

/** Compare (brief §8.8). The tray lives in the demo store; this renders it. */
export default async function ComparePage({ params }: PageProps<"/[locale]/compare">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("compare");
  const fa = locale === "fa";
  const tours = await api.tours.list({ pageSize: 200 });

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        overline={fa ? "کاروان" : "Karvan"}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <CompareTable
          tours={tours.items.map((tour) => ({
            id: tour.id,
            slug: tour.slug,
            title: { en: tour.title.en, fa: tour.title.fa },
            durationDays: tour.durationDays,
            basePriceCents: tour.basePriceCents,
            discountPercent: tour.discountPercent,
            ratingAvg: tour.ratingAvg,
            ratingCount: tour.ratingCount,
            groupType: tour.groupType,
            maxTravelersPerBooking: tour.maxTravelersPerBooking,
            activityLevel: tour.activityLevel,
            signature: tour.signature,
            inclusions: tour.inclusions.map((item) => item.en),
          }))}
        />
      </div>
    </>
  );
}
