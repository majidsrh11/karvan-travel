import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthSplit } from "@/components/auth/auth-split";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.verify" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

/** Reads `?email=` from the signup redirect (L-027). */
export const instant = false;

export default async function VerifyEmailPage({
  params,
  searchParams,
}: PageProps<"/[locale]/verify-email">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = (await searchParams) as Record<string, string | string[] | undefined>;
  const raw = query.email;
  const email = (Array.isArray(raw) ? raw[0] : raw) ?? "";

  const t = await getTranslations("auth.quotes.verify");

  return (
    <AuthSplit
      locale={locale}
      photo="hero-6"
      location={t("location")}
      quote={t("quote")}
      attribution={t("by")}
    >
      <VerifyEmailForm email={email} />
    </AuthSplit>
  );
}
