import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { getDatabase } from "@/lib/mock/db";
import { formatPrice } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "partners" });
  return { title: t("title"), description: t("lede") };
}

/** Partners (brief §8.14): benefits, a real commission table, application CTA. */
export default async function PartnersPage({ params }: PageProps<"/[locale]/partners">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("partners");
  const fa = locale === "fa";
  const agents = getDatabase().agents.slice(0, 6);

  const tiers = [
    { name: fa ? "شروع" : "Starter", volume: fa ? "تا ۵ رزرو در سال" : "up to 5 bookings / year", percent: 8 },
    { name: fa ? "رشد" : "Growth", volume: fa ? "۶ تا ۲۰ رزرو" : "6–20 bookings / year", percent: 11 },
    { name: fa ? "شریک" : "Partner", volume: fa ? "بیش از ۲۰ رزرو" : "20+ bookings / year", percent: 14 },
  ];

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        overline={fa ? "کاروان" : "Karvan"}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <SectionHeading title={t("commission")} />
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border">
          <table className="w-full min-w-[560px] border-collapse font-sans text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">{fa ? "سطح" : "Tier"}</th>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">{fa ? "حجم" : "Volume"}</th>
                <th scope="col" className="px-4 py-2.5 text-end font-medium">{fa ? "پورسانت" : "Commission"}</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier) => (
                <tr key={tier.name} className="border-t border-border">
                  <td className="px-4 py-2.5 font-medium">{tier.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{tier.volume}</td>
                  <td className="px-4 py-2.5 text-end tabular">{tier.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="mt-14">
          <SectionHeading title={fa ? "همکاران فعال" : "Current partners"} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <div key={agent.id} className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                <p className="font-display text-lg">{agent.company}</p>
                <p className="mt-1 text-xs text-muted-foreground">{agent.name}</p>
                <dl className="mt-3 space-y-1 font-sans text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <dt>{fa ? "رزروها" : "Bookings"}</dt>
                    <dd className="tabular">{agent.bookingsCount}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>{fa ? "پورسانت" : "Commission"}</dt>
                    <dd className="tabular">{agent.commissionPercent}%</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>{fa ? "در انتظار پرداخت" : "Payout pending"}</dt>
                    <dd className="tabular">
                      {formatPrice(agent.payoutPendingCents, { locale })}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-12 rounded-[var(--radius-card)] border border-border bg-primary-soft p-6">
          <a
            href="mailto:partners@karvanjourneys.example"
            className="inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
          >
            {t("apply")}
          </a>
        </div>
      </div>
    </>
  );
}
