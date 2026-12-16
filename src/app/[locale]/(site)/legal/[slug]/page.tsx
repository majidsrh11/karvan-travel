import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/page-hero";

export const LEGAL_PAGES = ["terms", "privacy", "cookies", "booking-conditions"] as const;
type LegalPage = (typeof LEGAL_PAGES)[number];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const key = slug?.[0];
  if (!key || !LEGAL_PAGES.includes(key as LegalPage)) return { title: "Not found" };
  const t = await getTranslations({ locale, namespace: "legal" });
  const name = key === "booking-conditions" ? t("bookingConditions") : t(key as never);
  return { title: name };
}

export function generateStaticParams() {
  // `/legal/[slug]` is a single segment — params must be a plain string, not an
  // array (that shape is only for catch-all routes). Cache Components also
  // rejects an empty list, so the seeded legal pages are returned.
  return LEGAL_PAGES.map((page) => ({ slug: page }));
}

const BODY: Record<LegalPage, { en: string[]; fa: string[] }> = {
  terms: {
    en: [
      "These terms govern use of the Karvan website and the booking of journeys through it. They are written to be read, not to hide behind.",
      "A booking is confirmed when we issue a reference and receive the deposit. Until then, prices and availability can change.",
      "We are a tour operator, not an airline. Flights are sold separately by the carrier and their conditions apply.",
      "Nothing in these terms removes any right you have under the consumer law of your country of residence.",
    ],
    fa: [
      "این شرایط، استفاده از وب‌سایت کاروان و رزرو سفر از طریق آن را تنظیم می‌کند. هدف این است که خوانده شود، نه پنهان بماند.",
      "رزرو زمانی قطعی است که شمارهٔ رزرو صادر و پیش‌پرداخت دریافت شود. تا آن زمان قیمت و موجودی می‌تواند تغییر کند.",
      "ما تورگردان هستیم، نه شرکت هواپیمایی. پرواز جداگانه توسط شرکت حمل فروخته می‌شود و شرایط آن اعمال می‌شود.",
      "هیچ‌چیز در این شرایط، حقوق قانونی شما در کشور محل اقامتتان را از بین نمی‌برد.",
    ],
  },
  privacy: {
    en: [
      "We collect what we need to run a trip: your name, contact details, passport data for the booking, and dietary or accessibility needs you choose to share.",
      "We do not sell personal data. Ever. Suppliers receive only the details needed to deliver the service.",
      "You can export or delete your data at any time from the account settings, and a request by email is honoured within 30 days.",
      "Analytics and marketing cookies stay off until you turn them on in the cookie banner.",
    ],
    fa: [
      "آنچه برای اجرای سفر لازم است جمع می‌کنیم: نام، اطلاعات تماس، داده‌های گذرنامه برای رزرو و نیازهای غذایی یا دسترسی که خودتان به اشتراک بگذارید.",
      "داده‌های شخصی را نمی‌فروشیم. هرگز. تأمین‌کنندگان فقط جزئیات لازم برای ارائهٔ خدمت را می‌بینند.",
      "هر زمان می‌توانید از تنظیمات حساب داده‌هایتان را خروجی بگیرید یا حذف کنید؛ درخواست ایمیلی تا ۳۰ روز انجام می‌شود.",
      "کوکی‌های تحلیلی و تبلیغاتی تا وقتی در بنر کوکی روشن نکنید خاموش می‌مانند.",
    ],
  },
  cookies: {
    en: [
      "Essential cookies keep you signed in, remember your language and hold your booking while you check out. The site cannot work without them.",
      "Analytics cookies tell us which pages are read. They are off by default and you can turn them off again at any time.",
      "Marketing cookies are only set with your explicit consent and never on the checkout.",
    ],
    fa: [
      "کوکی‌های ضروری نشست شما را نگه می‌دارند، زبان را به یاد می‌آورند و رزرو شما را هنگام پرداخت حفظ می‌کنند. سایت بدون آن‌ها کار نمی‌کند.",
      "کوکی‌های تحلیلی می‌گویند کدام صفحه‌ها خوانده می‌شوند. پیش‌فرض خاموش‌اند و هر زمان می‌توانید خاموششان کنید.",
      "کوکی‌های تبلیغاتی فقط با رضایت صریح شما تنظیم می‌شوند و هرگز در مرحلهٔ پرداخت.",
    ],
  },
  "booking-conditions": {
    en: [
      "A deposit of 20% secures your place; the balance is due 60 days before departure.",
      "Cancel more than 60 days before departure and the deposit is refunded in full. Between 60 and 30 days, 50% is retained. Under 30 days, the booking is non-refundable.",
      "We may change a route for safety reasons — weather, road closures, local advice. Where that happens we tell you before you travel, not after.",
      "Travel insurance is not included and is a condition of travelling with us.",
    ],
    fa: [
      "پیش‌پرداخت ۲۰٪ جا را رزرو می‌کند؛ مانده ۶۰ روز پیش از حرکت سررسید می‌شود.",
      "لغو بیش از ۶۰ روز پیش از حرکت: پیش‌پرداخت کامل بازگردانده می‌شود. بین ۶۰ تا ۳۰ روز، ۵۰٪ کسر می‌شود. کمتر از ۳۰ روز، بازگشتی نیست.",
      "ممکن است مسیر را به دلایل ایمنی تغییر دهیم — آب‌وهوا، بستن جاده، توصیهٔ محلی. در این صورت پیش از سفر خبر می‌دهیم، نه بعد از آن.",
      "بیمهٔ سفر شامل نیست و شرط سفر با ماست.",
    ],
  },
};

/** Legal pages (brief §8.14): one route, four documents, long-form typography. */
export default async function LegalPageRoute({
  params,
}: PageProps<"/[locale]/legal/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const key = Array.isArray(slug) ? slug[0] : slug;
  if (!key || !LEGAL_PAGES.includes(key as LegalPage)) notFound();

  const t = await getTranslations("legal");
  const fa = locale === "fa";
  const page = key as LegalPage;
  const title = page === "booking-conditions" ? t("bookingConditions") : t(page as never);
  const paragraphs = fa ? BODY[page].fa : BODY[page].en;

  return (
    <>
      <PageHero
        title={title}
        overline={fa ? "حقوقی" : "Legal"}
        breadcrumb={[{ label: fa ? "خانه" : "Home", href: "/" }, { label: title }]}
      />
      <article className="mx-auto w-full max-w-[1320px] px-4 pb-24 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-overline text-muted-foreground">{t("lastUpdated")}</p>
            <p className="mt-1 font-sans text-sm">2026-11-02</p>
            <p className="mt-4 text-xs text-muted-foreground">
              {fa ? "نسخهٔ نمایشی قالب" : "Template demo copy"}
            </p>
          </aside>
          <div className="max-w-2xl space-y-5 text-base leading-relaxed text-foreground/90">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
      </article>
    </>
  );
}
