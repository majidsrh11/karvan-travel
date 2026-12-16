import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { PlanTripWizard } from "@/components/site/plan-trip-wizard";
import { api } from "@/lib/api/client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "planTrip" });
  return { title: t("title"), description: t("lede") };
}

/** Plan a trip (brief §8.7): the wizard submits a real Lead into the mock db. */
export default async function PlanTripPage({ params }: PageProps<"/[locale]/plan-a-trip">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("planTrip");
  const fa = locale === "fa";
  const destinations = await api.destinations.list();

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        overline={fa ? "کاروان" : "Karvan"}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <PlanTripWizard
          destinations={destinations.map((destination) => ({
            id: destination.id,
            label: fa ? destination.name.fa : destination.name.en,
          }))}
        />
      </div>
    </>
  );
}
