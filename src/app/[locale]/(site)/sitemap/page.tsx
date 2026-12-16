import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import { Link } from "@/i18n/navigation";
import { routesByGroup, hrefFor, type RouteGroup } from "@/config/routes";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "sitemap" });
  return { title: t("title"), description: t("lede") };
}

const ORDER: RouteGroup[] = ["site", "booking", "auth", "account", "admin", "system"];

/**
 * Human sitemap (brief §8.14). Generated from the single route registry, so it
 * cannot drift from what the app actually serves. Dynamic routes are shown with
 * their sample parameter, which is exactly what the Demo Navigator uses.
 */
export default async function SitemapPage({ params }: PageProps<"/[locale]/sitemap">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("sitemap");
  const td = await getTranslations("demo");
  const fa = locale === "fa";

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {ORDER.map((group) => {
            const items = routesByGroup[group] ?? [];
            if (items.length === 0) return null;
            return (
              <section key={group}>
                <h2 className="font-display text-xl">{td(`groups.${group}` as never)}</h2>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {items.map((route) => (
                    <li key={route.path}>
                      <Link
                        href={hrefFor(route)}
                        className="font-sans text-sm text-muted-foreground hover:text-foreground hover:underline"
                      >
                        {route.path}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
