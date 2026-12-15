import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/theme/locale-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PresetSwitcher } from "@/components/theme/preset-switcher";
import { DesignSystemDemo } from "@/components/ui/design-system-demo";
import { ArrowLeft } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "designSystem" });
  return { title: t("title"), description: t("subtitle") };
}

const TOKEN_KEYS = [
  "primary",
  "primarySoft",
  "accent",
  "highlight",
  "lapis",
  "success",
  "warning",
  "destructive",
  "info",
  "night",
  "muted",
] as const;

export default async function DesignSystemPage({
  params,
}: PageProps<"/[locale]/design-system">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("designSystem");
  const tokenLabels = t.raw("tokenLabels") as Record<string, string>;
  const typeSample = t.raw("typeSample") as Record<string, string>;

  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-24 pt-6 sm:px-10">
      <header className="mb-12 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-2">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          <Logo variant="mark" size={30} />
        </Link>
        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <div className="mb-14 max-w-2xl">
        <p className="text-overline text-primary">Karvan · Silk Road Modern</p>
        <h1 className="mt-3 font-display text-display-lg">{t("title")}</h1>
        <p className="mt-4 text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="flex flex-col gap-14">
        {/* Colour tokens */}
        <section id="tokens" aria-labelledby="tokens-title" className="flex flex-col gap-5">
          <h2 id="tokens-title" className="font-display text-3xl">
            {t("sections.tokens")}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {TOKEN_KEYS.map((key) => {
              const cssVar =
                key === "primarySoft"
                  ? "var(--primary-soft)"
                  : `var(--${key})`;
              return (
                <div
                  key={key}
                  className="overflow-hidden rounded-[var(--radius-control)] border border-border bg-card"
                >
                  <div className="h-16" style={{ backgroundColor: cssVar }} />
                  <div className="flex flex-col gap-0.5 p-3">
                    <span className="font-sans text-sm font-medium">
                      {tokenLabels[key]}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular">
                      --{key === "primarySoft" ? "primary-soft" : key}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Presets */}
        <section id="presets" aria-labelledby="presets-title" className="flex flex-col gap-5">
          <h2 id="presets-title" className="font-display text-3xl">
            {t("sections.presets")}
          </h2>
          <PresetSwitcher />
        </section>

        {/* Typography */}
        <section id="typography" aria-labelledby="typography-title" className="flex flex-col gap-5">
          <h2 id="typography-title" className="font-display text-3xl">
            {t("sections.typography")}
          </h2>
          <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8">
            <p className="font-display text-display-lg">{typeSample.display}</p>
            <p className="font-display text-3xl">{typeSample.heading}</p>
            <p className="max-w-2xl text-base text-muted-foreground">{typeSample.body}</p>
            <p className="font-sans text-xs text-muted-foreground tabular">
              {typeSample.caption}
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-primary-soft px-3 py-1 font-sans text-xs">sans</span>
              <span className="rounded-full bg-primary-soft px-3 py-1 font-display text-xs">display</span>
              <span className="rounded-full bg-primary-soft px-3 py-1 font-mono text-xs">mono</span>
            </div>
          </div>
        </section>

        {/* Interactive demo */}
        <DesignSystemDemo />

        {/* RTL preview */}
        <section id="rtl" aria-labelledby="rtl-title" className="flex flex-col gap-5">
          <h2 id="rtl-title" className="font-display text-3xl">
            {t("rtl.label")}
          </h2>
          <div className="rounded-[var(--radius-card)] border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">{t("rtl.body")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                1,480.50
              </span>
              <span className="rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">
                KRN-8H4T2Q
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
