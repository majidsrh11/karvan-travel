import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";
import meta from "@/lib/mock/image-meta.json";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "credits" });
  return { title: t("title"), description: t("lede") };
}

interface ImageMeta {
  id: string;
  credit: { author: string; license: string; licenseUrl: string; sourceUrl: string };
}

/** Photo credits (brief §6.5), generated from the image metadata. */
export default async function CreditsPage({ params }: PageProps<"/[locale]/credits">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("credits");
  const entries = meta as ImageMeta[];

  return (
    <>
      <PageHero
        title={t("title")}
        lede={t("lede")}
        overline={locale === "fa" ? "حقوقی" : "Legal"}
        breadcrumb={[{ label: locale === "fa" ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        {entries.length === 0 ? (
          <p className="font-sans text-sm text-muted-foreground">
            {locale === "fa" ? "هنوز عکسی ثبت نشده است." : "No photographs recorded yet."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border">
            <table className="w-full min-w-[640px] border-collapse font-sans text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{t("slot")}</th>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{t("author")}</th>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{t("licence")}</th>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t border-border">
                    <td className="px-4 py-2.5 font-mono text-xs">{entry.id}</td>
                    <td className="px-4 py-2.5">{entry.credit.author}</td>
                    <td className="px-4 py-2.5">
                      <a href={entry.credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        {entry.credit.license}
                      </a>
                    </td>
                    <td className="px-4 py-2.5">
                      <a href={entry.credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        link
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
