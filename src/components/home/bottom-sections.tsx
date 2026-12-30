import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { KarvanImage } from "@/components/media/karvan-image";
import { CouponCard } from "@/components/site/coupon-card";
import { AppBand } from "@/components/site/app-band";
import { formatDate } from "@/lib/format";
import type { Coupon, JournalPost } from "@/lib/schemas";

/**
 * Home section 10 — coupon rail (brief §8.1). The coupon card reads the locale
 * itself, so this section only needs the data.
 */
export async function CouponsSection({ coupons }: { coupons: Coupon[] }) {
  const t = await getTranslations("homeSections");

  return (
    <section className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-overline text-primary">{t("coupons.overline")}</p>
          <h2 className="mt-2 font-display text-display-lg">{t("coupons.title")}</h2>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">{t("coupons.body")}</p>
        </div>
        <Link href="/deals" className="font-sans text-sm font-semibold text-primary hover:underline">
          {t("deals.viewAll")} →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((coupon) => (
          <CouponCard key={coupon.id} coupon={coupon} featured={coupon.featured} />
        ))}
      </div>
    </section>
  );
}

/** Home section 12 — from the journal: one feature + three (brief §8.1). */
export async function JournalSection({
  locale,
  posts,
}: {
  locale: string;
  posts: JournalPost[];
}) {
  const t = await getTranslations("homeSections");
  const fa = locale === "fa";
  const [feature, ...rest] = posts;

  return (
    <section className="border-y border-border bg-muted/30">
      <div className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-overline text-primary">{t("journal.overline")}</p>
            <h2 className="mt-2 font-display text-display-lg">{t("journal.title")}</h2>
          </div>
          <Link href="/journal" className="font-sans text-sm font-semibold text-primary hover:underline">
            {t("journal.viewAll")} →
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          {feature ? (
            <Link
              href={`/journal/${feature.slug}`}
              className="group flex flex-col overflow-hidden rounded-[var(--radius-media)] border border-border bg-card"
            >
              <div className="relative aspect-[16/9] bg-muted">
                <KarvanImage
                  id={feature.coverImage}
                  locale={locale}
                  fill
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="transition-transform duration-[var(--duration-4)] group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-col gap-2 p-5">
                <p className="text-overline text-muted-foreground">
                  {feature.category} · {feature.readMinutes} {fa ? "دقیقه" : "min"}
                </p>
                <p className="font-display text-2xl leading-tight">
                  {fa ? feature.title.fa : feature.title.en}
                </p>
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {fa ? feature.excerpt.fa : feature.excerpt.en}
                </p>
              </div>
            </Link>
          ) : null}

          <ul className="flex flex-col gap-3">
            {rest.slice(0, 3).map((post) => (
              <li key={post.id}>
                <Link
                  href={`/journal/${post.slug}`}
                  className="group flex gap-3 rounded-[var(--radius-card)] border border-border bg-card p-3"
                >
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-muted">
                    <KarvanImage id={post.coverImage} locale={locale} fill sizes="80px" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">
                      {post.category} ·{" "}
                      {formatDate(post.publishedAt.slice(0, 10), locale, { style: "short" })}
                    </p>
                    <p className="mt-1 font-display text-base leading-snug group-hover:underline">
                      {fa ? post.title.fa : post.title.en}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Home section 15 — app band and the press line (brief §8.1). */
export async function AppAndPressSection({ locale }: { locale: string }) {
  const t = await getTranslations("homeSections");

  return (
    <>
      <AppBand
        title={t("app.title")}
        body={t("app.body")}
        bullets={[t("app.bullets.one"), t("app.bullets.two"), t("app.bullets.three")]}
        scanLabel={t("app.scan")}
        badgeLabels={{ download: t("app.badges.download"), get: t("app.badges.get") }}
      />

      <section className="bg-night pb-16 text-night-foreground">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6">
          <p className="text-overline text-night-foreground/70">{t("press.label")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 opacity-70">
            {["Travel Weekly", "Silk Road Review", "The Continental", "Wander"].map((name) => (
              <span key={name} className="font-display text-lg tracking-tight">
                {name}
              </span>
            ))}
          </div>
          <blockquote className="mt-6 max-w-2xl">
            <p className="font-display text-xl leading-snug">{t("press.quote")}</p>
            <footer className="mt-2 text-xs text-night-foreground/55">{t("press.source")}</footer>
          </blockquote>
          <p className="sr-only">{locale}</p>
        </div>
      </section>
    </>
  );
}
