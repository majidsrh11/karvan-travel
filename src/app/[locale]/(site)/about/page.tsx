import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { RouteLine } from "@/components/motion/route-line";
import { CountUp } from "@/components/motion/primitives";
import { getDatabase } from "@/lib/mock/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title"), description: t("lede") };
}

const MILESTONES = [
  { year: "2014", en: "First caravan: Isfahan to Shiraz, nine travellers.", fa: "نخستین کاروان: اصفهان تا شیراز، نه مسافر." },
  { year: "2017", en: "Opened the Kyoto programme; hired our first Japanese guide.", fa: "برنامهٔ کیوتو آغاز شد؛ نخستین راهنمای ژاپنی." },
  { year: "2020", en: "Kept every guide on payroll through the closed year.", fa: "در سال بسته، همهٔ راهنماها را نگه داشتیم." },
  { year: "2023", en: "Thirty destinations, twelve flagship journeys.", fa: "سی مقصد و دوازده سفر شاخص." },
  { year: "2026", en: "Began carbon-accounted departures on every route.", fa: "شروع محاسبهٔ کربن برای تمام حرکت‌ها." },
];

/** About (brief §8.11) — the reference left this empty; this is the whole page. */
export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("about");
  const fa = locale === "fa";
  const db = getDatabase();
  const designers = db.staff.filter((member) => member.role !== "finance").slice(0, 4);

  return (
    <>
      <PageHero
        overline={fa ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <div className="grid gap-2 sm:grid-cols-3">
          {["about-1", "about-2", "about-3"].map((image) => (
            <div key={image} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-muted">
              <KarvanImage id={image} locale={locale} fill sizes="33vw" />
            </div>
          ))}
        </div>

        <section className="mt-16 grid gap-8 lg:grid-cols-2">
          <h2 className="font-display text-display-lg">{t("values")}</h2>
          <ul className="space-y-5">
            {[
              { en: "Guides are local and paid properly.", fa: "راهنماها محلی‌اند و درست دستمزد می‌گیرند." },
              { en: "We tell you the quiet hours, not the brochure hours.", fa: "ساعت‌های آرام را می‌گوییم، نه ساعت‌های بروشور." },
              { en: "If we have not run a route, we do not sell it.", fa: "مسیری را که خودمان نرفته‌ایم نمی‌فروشیم." },
              { en: "A day with nothing planned is a design decision.", fa: "روز بی‌برنامه یک تصمیم طراحی است." },
            ].map((value) => (
              <li key={value.en} className="flex gap-3 border-s-2 border-primary ps-4 font-sans text-base">
                {fa ? value.fa : value.en}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16">
          <SectionHeading title={t("stats")} overline={fa ? "اعداد" : "Numbers"} />
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: fa ? "مسافر" : "Travellers", value: 12480, suffix: "+" },
              { label: fa ? "مقصد" : "Destinations", value: db.destinations.length, suffix: "" },
              { label: fa ? "امتیاز" : "Rating", value: 4.9, suffix: "" },
              { label: fa ? "متخصص محلی" : "Local experts", value: 140, suffix: "" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                <dd className="font-display text-3xl">
                  <CountUp to={stat.value} suffix={stat.suffix} decimals={stat.value === 4.9 ? 1 : 0} />
                </dd>
                <dt className="mt-1 text-sm text-muted-foreground">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className="relative mt-16 overflow-hidden rounded-[var(--radius-media)] border border-border bg-card p-6 sm:p-10">
          <div className="pointer-events-none absolute inset-x-0 top-0 opacity-40" aria-hidden="true">
            <RouteLine className="h-24" />
          </div>
          <h2 className="relative font-display text-display-lg">{t("timeline")}</h2>
          <ol className="relative mt-8 space-y-6">
            {MILESTONES.map((milestone) => (
              <li key={milestone.year} className="flex gap-4">
                <span className="w-14 shrink-0 font-display text-xl tabular text-primary">
                  {milestone.year}
                </span>
                <p className="font-sans text-sm text-foreground/85">
                  {fa ? milestone.fa : milestone.en}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16">
          <SectionHeading title={t("team")} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {designers.map((member) => (
              <div key={member.id} className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                <p className="font-display text-lg">{member.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {member.role.replace("-", " ")}
                </p>
                <p className="mt-3 font-sans text-sm text-muted-foreground" dir="ltr">
                  {member.email}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
