import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "journal" });
  return { title: t("title"), description: t("lede") };
}

/** Journal index (brief §8.10): magazine layout, one feature + the rest. */
export default async function JournalPage({ params }: PageProps<"/[locale]/journal">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("journal");
  const fa = locale === "fa";
  const posts = await api.journal.list(18);

  const [feature, ...rest] = posts;

  return (
    <>
      <PageHero
        overline={fa ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        {feature ? (
          <Link
            href={`/journal/${feature.slug}`}
            className="group grid gap-6 overflow-hidden rounded-[var(--radius-media)] border border-border bg-card lg:grid-cols-2"
          >
            <div className="relative aspect-[16/10] bg-muted lg:aspect-auto">
              <KarvanImage id={feature.coverImage} locale={locale} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="transition-transform duration-[var(--duration-4)] group-hover:scale-[1.03]" />
            </div>
            <div className="flex flex-col justify-center gap-3 p-6 sm:p-10">
              <p className="text-overline text-primary">{feature.category}</p>
              <h2 className="font-display text-display-lg leading-tight">
                {fa ? feature.title.fa : feature.title.en}
              </h2>
              <p className="text-base text-muted-foreground">
                {fa ? feature.excerpt.fa : feature.excerpt.en}
              </p>
              <p className="mt-auto font-sans text-xs text-muted-foreground">
                {t("readTime", { count: feature.readMinutes })} ·{" "}
                {formatDate(feature.publishedAt.slice(0, 10), locale, { style: "short" })}
              </p>
            </div>
          </Link>
        ) : null}

        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
            <article key={post.id} className="group flex flex-col gap-3">
              <Link href={`/journal/${post.slug}`} className="block overflow-hidden rounded-[var(--radius-card)]">
                <span className="sr-only">{fa ? post.title.fa : post.title.en}</span>
                <div className="relative aspect-[16/10] bg-muted">
                  <KarvanImage id={post.coverImage} locale={locale} fill sizes="33vw" className="transition-transform duration-[var(--duration-4)] group-hover:scale-[1.03]" />
                </div>
              </Link>
              <p className="text-overline text-muted-foreground">
                {post.category} · {t("readTime", { count: post.readMinutes })}
              </p>
              <h3 className="font-display text-xl leading-tight">
                <Link href={`/journal/${post.slug}`} className="hover:underline">
                  {fa ? post.title.fa : post.title.en}
                </Link>
              </h3>
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {fa ? post.excerpt.fa : post.excerpt.en}
              </p>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
