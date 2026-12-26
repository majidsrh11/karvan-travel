import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthSplit } from "@/components/auth/auth-split";
import { TwoFactorForm } from "@/components/auth/two-factor-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.twoFactor" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

export default async function TwoFactorPage({ params }: PageProps<"/[locale]/two-factor">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth.quotes.twoFactor");

  return (
    <AuthSplit
      locale={locale}
      photo="dest-ha-long-bay-1"
      location={t("location")}
      quote={t("quote")}
      attribution={t("by")}
    >
      <TwoFactorForm />
    </AuthSplit>
  );
}
