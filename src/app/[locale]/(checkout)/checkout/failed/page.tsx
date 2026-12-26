import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, ArrowRight, LifeBuoy } from "lucide-react";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout.failed" });
  return { title: t("title"), robots: { index: false } };
}

const REASONS = ["declined", "network", "hold-expired", "unknown"] as const;
type Reason = (typeof REASONS)[number];

function readReason(value: string | string[] | undefined): Reason {
  const raw = Array.isArray(value) ? value[0] : value;
  return REASONS.includes(raw as Reason) ? (raw as Reason) : "unknown";
}

function readRef(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && /^KRN-[2-9A-HJ-NP-Z]{6}$/u.test(raw) ? raw : "KRN-8H4T2Q";
}

/**
 * Checkout failure (brief §8.15): why it failed, the retry path, the other
 * methods and a support link that quotes the reference. Reads `?reason=` and
 * `?ref=` so the payment step can send the visitor here with a real cause
 * instead of a generic apology.
 */
export const instant = false;

export default async function CheckoutFailedPage({
  params,
  searchParams,
}: PageProps<"/[locale]/checkout/failed">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = (await searchParams) as Record<string, string | string[] | undefined>;
  const reason = readReason(query.reason);
  const reference = readRef(query.ref);

  const t = await getTranslations("checkout.failed");
  const tc = await getTranslations("checkout");

  const retryHref = `/checkout?tour=${encodeURIComponent(
    (Array.isArray(query.tour) ? query.tour[0] : query.tour) ?? "kyoto-autumn-lanterns",
  )}&step=payment`;

  return (
    <div className="mx-auto w-full max-w-[620px] px-4 py-12 sm:px-6">
      <p className="inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1.5 font-sans text-xs font-semibold text-destructive">
        <AlertTriangle className="size-3.5" aria-hidden="true" />
        {t("title")}
      </p>

      <h1 className="mt-4 font-display text-3xl">{t("title")}</h1>
      <p className="mt-2 font-sans text-sm text-muted-foreground">{t("lede")}</p>

      <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-card p-4">
        <h2 className="font-sans text-sm font-semibold">{t("reasonTitle")}</h2>
        <p className="mt-1 font-sans text-sm text-foreground">{t(`reasons.${reason}` as never)}</p>
        <p className="mt-2 font-mono text-xs text-muted-foreground" dir="ltr">
          {reference}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link
          href={retryHref}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {t("retry")}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
        <Link
          href={retryHref}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border px-5 font-sans text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {t("otherMethods")}
        </Link>
      </div>

      <div className="mt-8 flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-muted/40 p-4">
        <LifeBuoy className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div>
          <Link
            href="/contact"
            className="font-sans text-sm font-semibold underline underline-offset-2 hover:text-primary"
          >
            {t("support")}
          </Link>
          <p className="mt-0.5 font-sans text-xs text-muted-foreground">
            {t("supportLede", { ref: reference })}
          </p>
        </div>
      </div>

      <p className="mt-6 font-sans text-xs text-muted-foreground">{tc("payment.trust")}</p>
    </div>
  );
}
