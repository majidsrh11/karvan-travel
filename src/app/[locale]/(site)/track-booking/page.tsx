import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { TrackBookingForm } from "@/components/site/track-booking-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "trackBooking" });
  return { title: t("title"), description: t("lede") };
}

/** Track booking (brief §8.9). */
export default async function TrackBookingPage({
  params,
}: PageProps<"/[locale]/track-booking">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("trackBooking");
  const fa = locale === "fa";

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        overline={fa ? "کاروان" : "Karvan"}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <TrackBookingForm />
      </div>
    </>
  );
}
