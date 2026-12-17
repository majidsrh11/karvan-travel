import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, SectionHeading } from "@/components/site/page-hero";
import { Link } from "@/i18n/navigation";
import { getDatabase } from "@/lib/mock/db";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });
  return { title: t("title"), description: t("lede") };
}

/**
 * Help centre (brief §8.13): search-first, categories, popular articles.
 *
 * The search form submits `?q=`, so the page must read it — a form that changes
 * the URL and a page that ignores it is a dead end (brief §0.4).
 */
export const instant = false;

export default async function HelpPage({
  params,
  searchParams,
}: PageProps<"/[locale]/help">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("help");
  const fa = locale === "fa";
  const db = getDatabase();

  const resolved = (await searchParams) as Record<string, string | string[] | undefined>;
  const rawQuery = Array.isArray(resolved.q) ? resolved.q[0] : resolved.q;
  const query = (rawQuery ?? "").trim();
  const needle = query.toLowerCase();

  const categories = [...new Set(db.help.map((article) => article.category))];

  // One filtered list feeds both sections, so a search never leaves stale
  // results sitting under a "popular" heading.
  const matches = db.help.filter((article) => {
    if (!needle) return true;
    const title = (fa ? article.title.fa : article.title.en).toLowerCase();
    const body = (fa ? article.body.fa : article.body.en).toLowerCase();
    return title.includes(needle) || body.includes(needle) || article.category.includes(needle);
  });

  const popular = [...matches].sort((a, b) => b.helpful - a.helpful).slice(0, 8);

  return (
    <>
      <PageHero
        overline={fa ? "پشتیبانی" : "Support"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        {/* Search-first hero: a real form that filters the article list */}
        <form action={`/${locale === "fa" ? "fa/" : ""}help`} className="mb-12">
          <label htmlFor="help-search" className="sr-only">
            {t("search")}
          </label>
          <div className="flex gap-2">
            <input
              id="help-search"
              name="q"
              type="search"
              defaultValue={query}
              placeholder={t("search")}
              className="h-12 flex-1 rounded-[var(--radius-control)] border border-input bg-card px-4 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
            <button
              type="submit"
              className="h-12 rounded-[var(--radius-control)] bg-primary px-6 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
            >
              {t("search")}
            </button>
          </div>
        </form>

        <section className="mb-14">
          <SectionHeading title={t("categories")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const count = matches.filter((article) => article.category === category).length;
              const first = matches.find((article) => article.category === category);
              if (count === 0 || !first) return null;
              return (
                <Link
                  key={category}
                  href={`/help/${category}/${first.slug}`}
                  className="rounded-[var(--radius-card)] border border-border bg-card p-5 hover:border-primary/40"
                >
                  <p className="font-display text-lg capitalize">{category.replace("-", " ")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {count} {fa ? "مقاله" : count === 1 ? "article" : "articles"}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <SectionHeading
            title={query ? `${t("popular")} — “${query}”` : t("popular")}
          />
          {popular.length === 0 ? (
            <p className="rounded-[var(--radius-card)] border border-dashed border-border bg-card px-5 py-8 font-sans text-sm text-muted-foreground">
              {fa ? "مقاله‌ای با این عبارت پیدا نشد." : "No article matches that search."}
            </p>
          ) : (
          <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card">
            {popular.map((article) => (
              <li key={article.id}>
                <Link
                  href={`/help/${article.category}/${article.slug}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 hover:bg-muted/50"
                >
                  <span className="font-sans text-sm font-medium">
                    {fa ? article.title.fa : article.title.en}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t("updated")} {formatDate(article.updatedAt.slice(0, 10), locale, { style: "short" })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          )}
        </section>

        <div className="mt-10 rounded-[var(--radius-card)] border border-border bg-primary-soft p-6">
          <Link href="/contact" className="font-sans text-sm font-semibold text-primary hover:underline">
            {t("contactUs")} →
          </Link>
        </div>
      </div>
    </>
  );
}
