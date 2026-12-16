import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { CountUp } from "@/components/motion/primitives";
import { RouteLine } from "@/components/motion/route-line";
import type { Tour } from "@/lib/schemas";

const STYLE_KEYS = [
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
] as const;

/** Home section 6 — why Karvan, with count-up stats (brief §8.1). */
export async function WhySection({ locale }: { locale: string }) {
  const t = await getTranslations("homeSections");
  void locale;

  return (
    <section className="border-y border-border bg-background">
      <div className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-overline text-primary">{t("why.overline")}</p>
          <h2 className="mt-2 font-display text-display-lg">{t("why.title")}</h2>
          <p className="mt-3 max-w-lg text-base text-muted-foreground">{t("why.body")}</p>

          <dl className="mt-8 grid grid-cols-2 gap-4">
            {[
              { label: t("why.stats.travellers"), to: 12480, suffix: "+", decimals: 0 },
              { label: t("why.stats.rating"), to: 4.9, suffix: "", decimals: 1 },
              { label: t("why.stats.experts"), to: 140, suffix: "", decimals: 0 },
              { label: t("why.stats.support"), to: 24, suffix: "/7", decimals: 0 },
            ].map((stat) => (
              <div key={stat.label}>
                <dd className="font-display text-3xl">
                  <CountUp to={stat.to} suffix={stat.suffix} decimals={stat.decimals} />
                </dd>
                <dt className="mt-0.5 text-xs text-muted-foreground">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {(["guides", "pace", "detail", "support"] as const).map((key) => (
            <li key={key} className="rounded-[var(--radius-card)] border border-border bg-card p-4">
              <p className="font-display text-lg leading-tight">{t(`why.points.${key}`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t(`why.points.${key}Body`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Home section 7 — how it works, four steps on a route line (brief §8.1). */
export async function HowSection({ locale }: { locale: string }) {
  const t = await getTranslations("homeSections");
  void locale;

  return (
    <section className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
      <div className="mb-8">
        <p className="text-overline text-primary">{t("how.overline")}</p>
        <h2 className="mt-2 font-display text-display-lg">{t("how.title")}</h2>
      </div>
      <div className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-6 hidden opacity-50 md:block"
          aria-hidden="true"
        >
          <RouteLine className="h-16" />
        </div>
        <ol className="relative grid gap-6 md:grid-cols-4">
          {(["choose", "customise", "book", "travel"] as const).map((key, index) => (
            <li
              key={key}
              className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-card p-5"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary font-display text-sm text-primary-foreground">
                {index + 1}
              </span>
              <p className="font-display text-lg">{t(`how.steps.${key}`)}</p>
              <p className="text-sm text-muted-foreground">{t(`how.steps.${key}Body`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Home section 8 — travel styles as tall photo cards (brief §8.1). */
export async function StylesSection({ locale }: { locale: string }) {
  const t = await getTranslations("homeSections");
  const tn = await getTranslations("nav");

  return (
    <section className="border-y border-border bg-muted/30">
      <div className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-overline text-primary">{t("styles.overline")}</p>
            <h2 className="mt-2 font-display text-display-lg">{t("styles.title")}</h2>
          </div>
          <Link href="/tours" className="font-sans text-sm font-semibold text-primary hover:underline">
            {t("styles.viewAll")} →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STYLE_KEYS.map((style) => (
            <Link
              key={style}
              href={`/travel-styles/${style}`}
              className="group relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] bg-muted"
            >
              <KarvanImage
                id={`style-${style}`}
                locale={locale}
                fill
                sizes="25vw"
                className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(8,17,24,0.85)_100%)]" />
              <p className="absolute inset-x-3 bottom-3 font-display text-base text-white">
                {tn(`styles.${style}` as never)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Home section 9 — one signature journey, full-bleed (brief §8.1). */
export async function SignatureSection({ locale, tour }: { locale: string; tour: Tour }) {
  const t = await getTranslations("homeSections");
  const fa = locale === "fa";

  const highlights = [
    t("signature.highlights.one"),
    t("signature.highlights.two"),
    t("signature.highlights.three"),
  ];

  return (
    <section className="relative isolate overflow-hidden bg-night text-night-foreground">
      <div className="absolute inset-0 -z-10">
        <KarvanImage id={tour.images[0]} locale={locale} fill sizes="100vw" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,17,24,0.94)_0%,rgba(8,17,24,0.72)_55%,rgba(8,17,24,0.45)_100%)]" />
      </div>
      <div className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6">
        <p className="text-overline text-accent">{t("signature.overline")}</p>
        <h2 className="mt-2 max-w-2xl font-display text-display-lg">
          {fa ? tour.title.fa : tour.title.en}
        </h2>
        <p className="mt-3 max-w-xl text-night-foreground/80">{t("signature.body")}</p>
        <ul className="mt-5 space-y-1.5">
          {highlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-2 text-sm text-night-foreground/85">
              <span aria-hidden="true" className="mt-1.5 size-1.5 rounded-full bg-accent" />
              {highlight}
            </li>
          ))}
        </ul>
        <Link
          href={`/tours/${tour.slug}`}
          className="mt-7 inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
        >
          {t("signature.cta")}
        </Link>
      </div>
    </section>
  );
}
