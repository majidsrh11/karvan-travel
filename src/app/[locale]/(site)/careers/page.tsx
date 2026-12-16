import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { MapPin } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "careers" });
  return { title: t("title"), description: t("lede") };
}

const ROLES = [
  {
    id: "ops-coordinator",
    en: "Operations coordinator — Tehran",
    fa: "هماهنگ‌کنندهٔ عملیات — تهران",
    type: { en: "Full time", fa: "تمام‌وقت" },
    body: {
      en: "You will run departures: manifests, guides, transfers and the phone that rings when a road closes.",
      fa: "حرکت‌ها را می‌چرخانید: مسیرها، راهنماها، انتقال‌ها و تلفنی که وقتی جاده بسته می‌شود زنگ می‌خورد.",
    },
  },
  {
    id: "travel-designer",
    en: "Travel designer — Kyoto",
    fa: "طراح سفر — کیوتو",
    type: { en: "Full time", fa: "تمام‌وقت" },
    body: {
      en: "You have lived in Kansai for a year or more and can name the quiet hours at the sites we sell.",
      fa: "یک سال یا بیشتر در کانسای زندگی کرده‌اید و ساعت‌های آرام مکان‌هایی را که می‌فروشیم می‌شناسید.",
    },
  },
  {
    id: "content-editor",
    en: "Content editor — remote",
    fa: "ویراستار محتوا — دورکاری",
    type: { en: "Contract", fa: "پیمانی" },
    body: {
      en: "You will write the Journal and keep the help centre honest. Persian and English, both fluent.",
      fa: "مجله را می‌نویسید و مرکز راهنما را صادق نگه می‌دارید. فارسی و انگلیسی، هر دو روان.",
    },
  },
];

/** Careers (brief §8.14): culture, open roles, a real application path. */
export default async function CareersPage({ params }: PageProps<"/[locale]/careers">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("careers");
  const fa = locale === "fa";

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        overline={fa ? "کاروان" : "Karvan"}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <p className="mb-10 max-w-2xl text-base text-muted-foreground">
          {fa
            ? "ما آدم‌هایی را استخدام می‌کنیم که مسیرهایی را که می‌فروشند خودشان رفته‌اند. اگر یکی از این موقعیت‌ها مناسب شماست، بنویسید."
            : "We hire people who have actually travelled the routes they sell. If one of these fits, write to us."}
        </p>

        <h2 className="font-display text-2xl">{t("openRoles")}</h2>
        <ul className="mt-4 divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card">
          {ROLES.map((role) => (
            <li key={role.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-xl">
                <p className="font-display text-lg">{fa ? role.fa : role.en}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  <MapPin className="me-1 inline size-3" aria-hidden="true" />
                  {fa ? role.type.fa : role.type.en}
                </p>
                <p className="mt-2 font-sans text-sm text-muted-foreground">
                  {fa ? role.body.fa : role.body.en}
                </p>
              </div>
              <a
                href={`mailto:careers@karvanjourneys.example?subject=${encodeURIComponent(role.en)}`}
                className="inline-flex h-10 items-center rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:border-primary hover:text-primary"
              >
                {t("apply")}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
