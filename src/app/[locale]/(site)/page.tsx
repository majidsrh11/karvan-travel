import { getTranslations, setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/theme/locale-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { RouteLine } from "@/components/motion/route-line";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <Logo variant="full" size={34} />
        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <section className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-6 pb-20 pt-10 sm:px-10">
        <div className="absolute inset-x-6 top-8 -z-10 opacity-50">
          <RouteLine className="h-40" />
        </div>
        <p className="text-overline text-primary">{t("overline")}</p>
        <h1 className="text-display-xl font-display max-w-3xl">{t("title")}</h1>
        <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
          {t("subtitle")}
        </p>
        <div>
          <Link
            href="/design-system"
            className="inline-flex h-12 items-center rounded-[var(--radius-control)] bg-primary px-6 font-sans text-sm font-semibold text-primary-foreground shadow-sm transition-[filter] hover:brightness-110"
          >
            {t("cta")}
          </Link>
        </div>
      </section>
    </main>
  );
}
