import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthSplit } from "@/components/auth/auth-split";
import { MagicLinkForm } from "@/components/auth/magic-link-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.magicLink" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

export default async function MagicLinkPage({ params }: PageProps<"/[locale]/magic-link">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth.quotes.magicLink");

  return (
    <AuthSplit
      locale={locale}
      photo="dest-jaipur-2"
      location={t("location")}
      quote={t("quote")}
      attribution={t("by")}
    >
      <MagicLinkForm />
    </AuthSplit>
  );
}
