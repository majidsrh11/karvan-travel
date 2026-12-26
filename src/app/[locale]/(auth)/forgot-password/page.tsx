import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthSplit } from "@/components/auth/auth-split";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.forgot" });
  return { title: t("title"), description: t("lede") };
}

export default async function ForgotPasswordPage({
  params,
}: PageProps<"/[locale]/forgot-password">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth.quotes.forgot");

  return (
    <AuthSplit
      locale={locale}
      photo="hero-4"
      location={t("location")}
      quote={t("quote")}
      attribution={t("by")}
    >
      <ForgotPasswordForm />
    </AuthSplit>
  );
}
