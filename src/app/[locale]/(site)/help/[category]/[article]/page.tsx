import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { Link } from "@/i18n/navigation";
import { getDatabase } from "@/lib/mock/db";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; category: string; article: string }>;
}): Promise<Metadata> {
  const { locale, article } = await params;
  const found = getDatabase().help.find((item) => item.slug === article);
  if (!found) return { title: "Article not found" };
  return {
    title: locale === "fa" ? found.title.fa : found.title.en,
  };
}

export function generateStaticParams() {
  // Cache Components requires at least one result here.
  return getDatabase()
    .help.slice(0, 8)
    .map((article) => ({ category: article.category, article: article.slug }));
}

/** Help article (brief §8.13): breadcrumb, body, feedback, related links. */
export default async function HelpArticlePage({
  params,
}: PageProps<"/[locale]/help/[category]/[article]">) {
  const { locale, category, article } = await params;
  setRequestLocale(locale);

  const db = getDatabase();
  const found = db.help.find((item) => item.slug === article);
  if (!found) notFound();

  const t = await getTranslations("help");
  const fa = locale === "fa";
  const related = db.help
    .filter((item) => item.category === category && item.id !== found.id)
    .slice(0, 3);

  return (
    <>
      <PageHero
        overline={category.replace("-", " ")}
        title={fa ? found.title.fa : found.title.en}
        breadcrumb={[
          { label: fa ? "خانه" : "Home", href: "/" },
          { label: t("title"), href: "/help" },
          { label: category.replace("-", " "), href: "/help" },
          { label: fa ? found.title.fa : found.title.en },
        ]}
      />

      <article className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          <div>
            <p className="font-sans text-xs text-muted-foreground">
              {t("updated")} {formatDate(found.updatedAt.slice(0, 10), locale, { style: "short" })}
            </p>

            <div className="mt-6 max-w-2xl space-y-4 text-base leading-relaxed text-foreground/90">
              <p>{fa ? found.body.fa : found.body.en}</p>
              <p className="text-muted-foreground">
                {fa
                  ? "اگر پاسخ پرسش شما نبود، ما را در جریان بگذارید تا این مقاله را کامل‌تر کنیم."
                  : "If that did not answer your question, tell us and we will improve this article."}
              </p>
            </div>

            <div className="mt-10 rounded-[var(--radius-card)] border border-border bg-card p-5">
              <p className="font-sans text-sm font-medium">{t("helpful")}</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="rounded-full border border-border px-4 py-1.5 font-sans text-sm hover:border-primary hover:text-primary"
                >
                  {t("yes")}
                </button>
                <button
                  type="button"
                  className="rounded-full border border-border px-4 py-1.5 font-sans text-sm hover:border-primary hover:text-primary"
                >
                  {t("no")}
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {found.helpful} {fa ? "نفر گفتند مفید بود" : "found this helpful"}
              </p>
            </div>

            <Link
              href="/help"
              className="mt-8 inline-flex font-sans text-sm font-semibold text-primary hover:underline"
            >
              ← {t("title")}
            </Link>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-overline text-muted-foreground">{t("related")}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {related.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/help/${item.category}/${item.slug}`}
                    className="font-sans text-sm hover:underline"
                  >
                    {fa ? item.title.fa : item.title.en}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/contact"
              className="mt-6 inline-flex font-sans text-sm font-semibold text-primary hover:underline"
            >
              {t("contactUs")} →
            </Link>
          </aside>
        </div>
      </article>
    </>
  );
}
