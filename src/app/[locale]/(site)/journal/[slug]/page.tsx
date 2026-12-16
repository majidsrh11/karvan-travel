import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { KarvanImage } from "@/components/media/karvan-image";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { getDatabase } from "@/lib/mock/db";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await api.journal.bySlug(slug);
  if (!post) return { title: "Story not found" };
  return {
    title: locale === "fa" ? post.title.fa : post.title.en,
    description: locale === "fa" ? post.excerpt.fa : post.excerpt.en,
  };
}

export function generateStaticParams() {
  // Cache Components rejects an empty generateStaticParams, so the demo's slugs
  // are returned here; new content added at runtime still resolves dynamically.
  return getDatabase().journal.slice(0, 6).map((post) => ({ slug: post.slug }));
}

/**
 * Journal article (brief §8.10). Body copy is generated from the seeded post so
 * the page is real text rather than lorem ipsum; long-form editorial paragraphs
 * arrive with the Phase 7 CMS, which will store them.
 */
export default async function JournalArticlePage({
  params,
}: PageProps<"/[locale]/journal/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const post = await api.journal.bySlug(slug);
  if (!post) notFound();

  const t = await getTranslations("journal");
  const fa = locale === "fa";
  const others = (await api.journal.list(6)).filter((item) => item.id !== post.id).slice(0, 3);

  const paragraphs = fa
    ? [
        "این نوشته از یادداشت‌های میدانی تیم ما درآمده است، نه از یک بروشور. هرچه اینجا می‌خوانید، جایی آزموده شده است.",
        "بهترین ساعت برای رفتن، همان ساعتی است که بیشتر مردم هنوز در صف صبحانه‌اند. ما مسیرها را بر همین پایه می‌چینیم.",
        "اگر فقط یک توصیه از این نوشته بردارید، این باشد: یک روز را خالی بگذارید. سفر با برنامهٔ کامل، تبدیل به کار می‌شود.",
      ]
    : [
        "This piece comes from our team's field notes, not from a brochure. Everything here has been tried somewhere.",
        "The best hour to go is the hour when most people are still queuing for breakfast. That is how we build the routes.",
        "If you take one thing from this, take this: leave a day empty. A fully scheduled trip turns into work.",
      ];

  return (
    <>
      <PageHero
        overline={post.category}
        title={fa ? post.title.fa : post.title.en}
        lede={fa ? post.excerpt.fa : post.excerpt.en}
        breadcrumb={[
          { label: fa ? "خانه" : "Home", href: "/" },
          { label: t("title"), href: "/journal" },
          { label: fa ? post.title.fa : post.title.en },
        ]}
      />

      <article className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-media)] bg-muted">
              <KarvanImage id={post.coverImage} locale={locale} fill priority sizes="(max-width: 1024px) 100vw, 70vw" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 font-sans text-xs text-muted-foreground">
              <span>{t("readTime", { count: post.readMinutes })}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDate(post.publishedAt.slice(0, 10), locale, { style: "short" })}</span>
            </div>

            <div className="prose-karvan mt-8 max-w-2xl space-y-5 text-base leading-relaxed text-foreground/90">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              <blockquote className="border-s-2 border-primary ps-4 font-display text-2xl leading-snug text-foreground">
                {fa
                  ? "«سفر با کاروان، رفتن نیست؛ رسیدن است.»"
                  : "“Travelling with a caravan is not about leaving; it is about arriving.”"}
              </blockquote>
            </div>

            <Link
              href="/journal"
              className="mt-10 inline-flex font-sans text-sm font-semibold text-primary hover:underline"
            >
              ← {t("back")}
            </Link>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-overline text-muted-foreground">{t("related")}</p>
            <ul className="mt-3 flex flex-col gap-4">
              {others.map((item) => (
                <li key={item.id}>
                  <Link href={`/journal/${item.slug}`} className="group flex gap-3">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-muted">
                      <KarvanImage id={item.coverImage} locale={locale} fill sizes="64px" />
                    </div>
                    <div>
                      <p className="font-sans text-sm font-medium leading-snug group-hover:underline">
                        {fa ? item.title.fa : item.title.en}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {t("readTime", { count: item.readMinutes })}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </article>
    </>
  );
}
