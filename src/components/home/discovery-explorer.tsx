import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { formatPrice } from "@/lib/format";
import type { Destination, Region } from "@/lib/schemas";

const STYLE_KEYS = ["adventure", "cultural", "beach", "honeymoon"] as const;

/** Home section 2 — quick discovery chip rail (brief §8.1). */
export async function DiscoveryStrip() {
  const t = await getTranslations("homeSections");
  const ts = await getTranslations("searchConsole");

  const chips = [
    { label: t("discovery.under1000"), href: "/tours?maxPrice=100000" },
    { label: t("discovery.lastMinute"), href: "/deals" },
    { label: t("discovery.smallGroups"), href: "/tours?groupType=small-group" },
    { label: t("discovery.visaFree"), href: "/destinations?region=mena" },
    ...STYLE_KEYS.map((style) => ({
      label: ts(`style.${style}` as never),
      href: `/travel-styles/${style}`,
    })),
  ];

  return (
    <section className="border-b border-border bg-background">
      <div className="mx-auto flex w-full max-w-[1320px] items-center gap-2 overflow-x-auto px-4 py-4 sm:px-6">
        <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {t("discovery.label")}
        </span>
        {chips.map((chip) => (
          <Link
            key={chip.href + chip.label}
            href={chip.href}
            className="shrink-0 rounded-full border border-border px-3 py-1 font-sans text-xs text-foreground/80 hover:border-primary hover:text-primary"
          >
            {chip.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Home section 4 — destination explorer with region tabs (brief §8.1). */
export async function ExplorerSection({
  locale,
  destinations,
  cheapestByDestination,
}: {
  locale: string;
  destinations: Destination[];
  cheapestByDestination: Map<string, number>;
}) {
  const t = await getTranslations("homeSections");
  const tn = await getTranslations("nav");
  const fa = locale === "fa";

  const allRegions: Region[] = ["asia", "europe", "mena", "africa", "americas", "oceania"];
  const present = new Set(destinations.map((destination) => destination.region));
  const regions = allRegions.filter((region) => present.has(region));

  return (
    <section className="border-y border-border bg-muted/30">
      <div className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-overline text-primary">{t("explorer.overline")}</p>
            <h2 className="mt-2 font-display text-display-lg">{t("explorer.title")}</h2>
            <p className="mt-3 text-sm text-muted-foreground">{t("explorer.body")}</p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {regions.map((region) => (
                <Link
                  key={region}
                  href={`/destinations?region=${region}`}
                  className="rounded-full border border-border px-3 py-1 font-sans text-xs text-foreground/80 hover:border-primary hover:text-primary"
                >
                  {tn(`regions.${region}` as never)}
                </Link>
              ))}
            </div>
            <Link
              href="/destinations"
              className="mt-5 inline-flex font-sans text-sm font-semibold text-primary hover:underline"
            >
              {t("explorer.viewAll")} →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {destinations.slice(0, 6).map((destination) => {
              const from = cheapestByDestination.get(destination.id);
              return (
                <Link
                  key={destination.id}
                  href={`/destinations/${destination.slug}`}
                  className="group relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] bg-muted"
                >
                  <KarvanImage
                    id={destination.images[0]}
                    locale={locale}
                    fill
                    sizes="(max-width: 640px) 50vw, 22vw"
                    className="transition-transform duration-[var(--duration-4)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(8,17,24,0.86)_100%)]" />
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <p className="font-display text-base leading-tight">
                      {fa ? destination.name.fa : destination.name.en}
                    </p>
                    <p className="text-[11px] text-white/70">
                      {from !== undefined
                        ? formatPrice(from, { locale })
                        : fa
                          ? destination.country.fa
                          : destination.country.en}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
