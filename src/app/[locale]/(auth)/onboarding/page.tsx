import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthSplit } from "@/components/auth/auth-split";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.onboarding" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

export default async function OnboardingPage({ params }: PageProps<"/[locale]/onboarding">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth.quotes.onboarding");

  return (
    <AuthSplit
      locale={locale}
      photo="dest-kyoto-1"
      location={t("location")}
      quote={t("quote")}
      attribution={t("by")}
    >
      <OnboardingForm />
    </AuthSplit>
  );
}
