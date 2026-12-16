import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mail, Phone, MessageCircle, MapPin } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { ContactForm } from "@/components/site/contact-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title"), description: t("lede") };
}

/** Contact (brief §8.12): options first, form second, no dead ends. */
export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("contact");
  const tf = await getTranslations("footer");
  const fa = locale === "fa";

  return (
    <>
      <PageHero
        overline={fa ? "کاروان" : "Karvan"}
        title={t("title")}
        lede={t("lede")}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: t("title") }]}
      />

      <div className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 pb-24 sm:px-6 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="grid gap-3 sm:grid-cols-2">
            <a
              href="tel:+982188882041"
              className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 hover:border-primary/40"
            >
              <Phone className="mt-0.5 size-4 text-primary" aria-hidden="true" />
              <span>
                <span className="block text-overline text-muted-foreground">{t("callUs")}</span>
                <span className="font-sans text-sm" dir="ltr">
                  {tf("trust.phone")}
                </span>
              </span>
            </a>
            <a
              href="mailto:hello@karvanjourneys.example"
              className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 hover:border-primary/40"
            >
              <Mail className="mt-0.5 size-4 text-primary" aria-hidden="true" />
              <span>
                <span className="block text-overline text-muted-foreground">Email</span>
                <span className="font-sans text-sm" dir="ltr">
                  {tf("trust.email")}
                </span>
              </span>
            </a>
            <a
              href="https://wa.me/982188882041"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 hover:border-primary/40"
            >
              <MessageCircle className="mt-0.5 size-4 text-primary" aria-hidden="true" />
              <span>
                <span className="block text-overline text-muted-foreground">{t("whatsapp")}</span>
                <span className="font-sans text-sm">{tf("responseTime")}</span>
              </span>
            </a>
            <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4">
              <MapPin className="mt-0.5 size-4 text-primary" aria-hidden="true" />
              <span>
                <span className="block text-overline text-muted-foreground">{t("office")}</span>
                <span className="font-sans text-sm">{tf("trust.address")}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{tf("trust.hours")}</span>
              </span>
            </div>
          </div>

          <div className="topo mt-6 flex min-h-56 items-center justify-center rounded-[var(--radius-card)] border border-border bg-muted">
            <p className="font-sans text-xs text-muted-foreground">
              {fa ? "نقشه در فاز ۸ با MapLibre جایگزین می‌شود" : "Map placeholder — MapLibre lands in Phase 8"}
            </p>
          </div>
        </div>

        <div>
          <h2 className="mb-3 font-display text-2xl">{t("formTitle")}</h2>
          <ContactForm />
        </div>
      </div>
    </>
  );
}
