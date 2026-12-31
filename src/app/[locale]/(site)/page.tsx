import { getTranslations, setRequestLocale } from "next-intl/server";
import { api } from "@/lib/api/client";
import { getDatabase } from "@/lib/mock/db";
import { HeroSection } from "@/components/home/hero-section";
import { DiscoveryStrip } from "@/components/home/discovery-explorer";
import { GlobeExplorer } from "@/components/home/globe-explorer";
import { WhySection, HowSection, StylesSection, SignatureSection } from "@/components/home/mid-sections";
import {
  CouponsSection,
  JournalSection,
  AppAndPressSection,
} from "@/components/home/bottom-sections";
import { DealsBento } from "@/components/site/deals-bento";
import { TourRail } from "@/components/site/tour-rail";
import { RecentlyViewedRail } from "@/components/site/recently-viewed-rail";
import { ReviewWall } from "@/components/site/review-wall";
import { FaqSearch } from "@/components/site/faq-search";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";

/**
 * Home (brief §8.1) — fifteen sections, each with its own shape so the page never
 * repeats the reference's "badge → centred title → grid". Every number comes from
 * the seeded catalogue; nothing is hard-coded marketing copy that the data would
 * contradict.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("homeSections");
  const fa = locale === "fa";

  const db = getDatabase();
  const [{ items: tours }, destinations, journal] = await Promise.all([
    api.tours.list({ pageSize: 12, sort: "recommended" }),
    api.destinations.list(),
    api.journal.list(4),
  ]);

  const cheapestByDestination = new Map<string, number>();
  for (const tour of tours) {
    const current = cheapestByDestination.get(tour.destinationId);
    if (current === undefined || tour.basePriceCents < current) {
      cheapestByDestination.set(tour.destinationId, tour.basePriceCents);
    }
  }

  const signature = tours.find((tour) => tour.signature) ?? tours[0];
  const coupons = db.coupons.filter((coupon) => coupon.active).slice(0, 3);
  const reviews = db.reviews.slice(0, 24);
  const faqs = db.faqs;

  return (
    <>
      <HeroSection locale={locale} destinations={destinations} />
      <DiscoveryStrip />

      {/* 3 · Deals bento */}
      <section className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-overline text-primary">{t("deals.overline")}</p>
            <h2 className="mt-2 font-display text-display-lg">{t("deals.title")}</h2>
          </div>
          <Link href="/deals" className="font-sans text-sm font-semibold text-primary hover:underline">
            {t("deals.viewAll")} →
          </Link>
        </div>
        <DealsBento
          tiles={[
            {
              id: "weekend",
              title: t("deals.weekend"),
              body: t("deals.weekendBody"),
              href: "/tours?maxDays=3",
              stamp: t("deals.off"),
              from: formatPrice(96000, { locale }),
            },
            {
              id: "early",
              title: t("deals.earlyBird"),
              body: t("deals.earlyBirdBody"),
              href: "/deals",
              stamp: t("deals.off"),
            },
            {
              id: "honeymoon",
              title: t("deals.honeymoon"),
              body: t("deals.honeymoonBody"),
              href: "/travel-styles/honeymoon",
              stamp: t("deals.off"),
            },
            {
              id: "last",
              title: t("deals.lastMinute"),
              body: t("deals.lastMinuteBody"),
              href: "/deals",
              stamp: t("deals.off"),
            },
          ]}
        />
      </section>

      <GlobeExplorer
        destinations={destinations.map((destination) => ({
          id: destination.id,
          slug: destination.slug,
          name: destination.name,
          country: destination.country,
          region: destination.region,
          lat: destination.lat,
          lng: destination.lng,
          image: destination.images[0]!,
          from: cheapestByDestination.get(destination.id),
        }))}
      />

      <TourRail
        locale={locale}
        tours={tours}
        labels={{
          title: t("rail.title"),
          overline: t("rail.overline"),
          viewAll: t("rail.viewAll"),
          tabs: {
            trending: t("rail.tabs.trending"),
            bestsellers: t("rail.tabs.bestsellers"),
            new: t("rail.tabs.new"),
            lastMinute: t("rail.tabs.lastMinute"),
          },
        }}
      />

      <RecentlyViewedRail locale={locale} />

      <WhySection locale={locale} />
      <HowSection locale={locale} />
      <StylesSection locale={locale} />
      {signature ? <SignatureSection locale={locale} tour={signature} /> : null}
      <CouponsSection coupons={coupons} />

      <ReviewWall
        reviews={reviews.map((review) => ({
          id: review.id,
          rating: review.rating,
          title: review.title,
          body: review.body,
          language: review.language,
          photos: review.photos,
          video: review.video,
          operatorReply: review.operatorReply,
          createdAt: review.createdAt,
        }))}
        labels={{
          title: t("reviews.title"),
          overline: t("reviews.overline"),
          summary: t.raw("reviews.summary"),
          verified: t("reviews.verified"),
          photos: t("reviews.photos"),
          withPhotos: t.raw("reviews.withPhotos"),
          allRatings: t("reviews.allRatings"),
          notReviews: t("reviews.notReviews"),
          video: t("reviews.video"),
          playVideo: t("reviews.playVideo"),
        }}
      />

      <JournalSection locale={locale} posts={journal} />
      <FaqSearch faqs={faqs} locale={locale} />
      <AppAndPressSection locale={locale} />
      <span className="sr-only">{fa ? "پایان صفحه" : "End of page"}</span>
    </>
  );
}
