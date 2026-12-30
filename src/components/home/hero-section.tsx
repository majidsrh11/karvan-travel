import { getTranslations } from "next-intl/server";
import { KarvanImage } from "@/components/media/karvan-image";
import { RouteLine } from "@/components/motion/route-line";
import { SearchConsole } from "@/components/site/search-console";
import type { Destination } from "@/lib/schemas";

/** Home section 1 — cinematic hero with the trip search console (brief §8.1). */
export async function HeroSection({
  locale,
  destinations,
}: {
  locale: string;
  destinations: Destination[];
}) {
  const t = await getTranslations("homeSections");
  const fa = locale === "fa";

  return (
    <section className="relative isolate overflow-hidden bg-night text-night-foreground">
      <div className="absolute inset-0 -z-10">
        <KarvanImage id="hero-1" locale={locale} priority fill sizes="100vw" quality={55} className="size-full" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,17,24,0.22)_0%,rgba(8,17,24,0.68)_58%,rgba(8,17,24,0.96)_100%)]" />
      </div>

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-36 sm:px-6 sm:pt-44">
        <p className="text-overline text-accent">
          {fa ? "سفر، با تمام جزئیات" : "Travel, thoughtfully handled"}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-display-2xl">
          {fa ? "سفرها، با ظرافت طراحی‌شده." : "Journeys, beautifully orchestrated."}
        </h1>
        <p className="mt-4 max-w-xl text-lg text-night-foreground/80">
          {fa
            ? "تورهای طراحی‌شده به دست متخصصان، از جادهٔ ابریشم تا سراسر جهان — تمام جزئیات از ابتدا تا انتها."
            : "Expert-designed journeys from the Silk Road outward — every detail handled end to end."}
        </p>

        <div className="mt-8 max-w-4xl">
          <SearchConsole
            destinations={destinations.map((destination) => ({
              id: destination.id,
              label: fa ? destination.name.fa : destination.name.en,
              country: fa ? destination.country.fa : destination.country.en,
            }))}
          />
        </div>

        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-night-foreground/75">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="text-accent">
              ★★★★★
            </span>
            {t("trust.rating")}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {t("trust.licensed")}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {t("trust.flexible")}
          </li>
        </ul>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-8 -z-10 opacity-40"
        aria-hidden="true"
      >
        <RouteLine className="h-28" />
      </div>
    </section>
  );
}
