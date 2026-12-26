import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthSplit } from "@/components/auth/auth-split";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.reset" });
  return { title: t("title"), description: t("lede"), robots: { index: false } };
}

/** Reads `?token=` from the reset link, which is request-time data (L-027). */
export const instant = false;

export default async function ResetPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = (await searchParams) as Record<string, string | string[] | undefined>;
  const raw = query.token;
  const token = (Array.isArray(raw) ? raw[0] : raw) ?? "";

  const t = await getTranslations("auth.quotes.reset");

  return (
    <AuthSplit
      locale={locale}
      photo="hero-5"
      location={t("location")}
      quote={t("quote")}
      attribution={t("by")}
    >
      <ResetPasswordForm token={token} />
    </AuthSplit>
  );
}
