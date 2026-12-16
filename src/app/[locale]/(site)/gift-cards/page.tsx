import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { GiftCardBuilder } from "@/components/site/gift-card-builder";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "giftCards" });
  return { title: t("title"), description: t("lede") };
}

/** Gift cards (brief §8.14): ticket-shaped design picker with a live preview. */
export default async function GiftCardsPage({
  params,
}: PageProps<"/[locale]/gift-cards">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("giftCards");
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
        <GiftCardBuilder locale={locale} />
      </div>
    </>
  );
}
