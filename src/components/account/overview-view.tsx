"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle,
  Circle,
  CloudRain,
  CreditCard,
  FileText,
  Heart,
  MapPin,
  MessageCircle,
  Sun,
  TrendingDown,
  CloudSun,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import { nextTierInfo, passportStatus } from "@/lib/account/logic";
import { KarvanImage } from "@/components/media/karvan-image";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  ProgressRing,
  Sparkline,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";
import type { Booking, Destination, Tour, Traveler } from "@/lib/schemas";
import type { WishlistItem } from "@/lib/schemas/account";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface OverviewData {
  bookings: Booking[];
  tours: Tour[];
  destinations: Destination[];
  departures: Map<string, string>;
  wishItems: WishlistItem[];
  collectionsCount: number;
  docs: { id: string; kind: string; expiresAt: string | null }[];
  entries: { points: number }[];
  notifications: { id: string; kind: string; title: { en: string; fa: string }; createdAt: string; read: boolean }[];
  threads: { id: string; slug: string; subject: string; bookingId: string | null; unread: boolean }[];
  travelers: Traveler[];
  preferences: { dietary: string };
}

function useHydrated() {
  return React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
}

export function OverviewView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const fa = locale === "fa";
  const hydrated = useHydrated();
  const [now, setNow] = React.useState<number | null>(null);

  const query = useAccountQuery<OverviewData | null>(async () => {
    if (!hydrated) return null;
    const [bookings, toursPage, destinations, wishItems, collections, docs, entries, notifications, threads, travelers, preferences] =
      await Promise.all([
        api.bookings.list(ACCOUNT_CUSTOMER_ID),
        api.tours.list({ pageSize: 100 }),
        api.destinations.list(),
        api.wishlist.items(ACCOUNT_CUSTOMER_ID),
        api.wishlist.collections(ACCOUNT_CUSTOMER_ID),
        api.documents.list(ACCOUNT_CUSTOMER_ID),
        api.rewards.entries(ACCOUNT_CUSTOMER_ID),
        api.notifications.list(ACCOUNT_CUSTOMER_ID),
        api.messages.threads(ACCOUNT_CUSTOMER_ID),
        api.accountTravelers.list(ACCOUNT_CUSTOMER_ID),
        api.settings.preferences(ACCOUNT_CUSTOMER_ID),
      ]);
    const activeTourIds = Array.from(
      new Set(bookings.filter((b) => b.status !== "cancelled" && b.status !== "completed").map((b) => b.tourId)),
    );
    const depLists = await Promise.all(activeTourIds.map((id) => api.tours.departures(id)));
    const departures = new Map<string, string>();
    for (const list of depLists) for (const dep of list) departures.set(dep.id, dep.startDate);
    return {
      bookings,
      tours: toursPage.items,
      destinations,
      departures,
      wishItems,
      collectionsCount: collections.length,
      docs,
      entries,
      notifications,
      threads,
      travelers,
      preferences,
    };
  }, [hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    // `setNow` runs from timer callbacks (async), never synchronously inside the
    // effect body — React Compiler's `set-state-in-effect` rule rejects the
    // synchronous form (L-008).
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const data = query.data;
  const todayISO = new Date().toISOString().slice(0, 10);
  const tourById = new Map(data.tours.map((tour) => [tour.id, tour]));
  const departureDate = (booking: Booking): string | null =>
    booking.departureId ? (data.departures.get(booking.departureId) ?? null) : null;

  const upcoming = data.bookings
    .filter((booking) => booking.status !== "cancelled" && booking.status !== "completed")
    .filter((booking) => {
      const date = departureDate(booking);
      return !date || date >= todayISO;
    })
    .sort((a, b) => (departureDate(a) ?? "9999").localeCompare(departureDate(b) ?? "9999"));
  const completed = data.bookings.filter((booking) => booking.status === "completed");
  const nextTrip = upcoming[0] ?? null;
  const nextTour = nextTrip ? tourById.get(nextTrip.tourId) : undefined;
  const nextDate = nextTrip ? departureDate(nextTrip) : null;

  const completedTours = completed
    .map((booking) => tourById.get(booking.tourId))
    .filter((tour): tour is Tour => Boolean(tour));
  const completedVenues = Array.from(
    new Set(completedTours.map((tour) => tour.destinationId)),
  )
    .map((id) => data.destinations.find((destination) => destination.id === id))
    .filter((destination): destination is Destination => Boolean(destination));
  const visitedCountries = new Set(completedVenues.map((destination) => destination.countryCode));
  const nights = completedTours.reduce((sum, tour) => sum + tour.durationNights, 0);
  const points = data.entries.reduce((sum, entry) => sum + entry.points, 0);
  const tier = nextTierInfo(points);

  const passportWarn = data.travelers.some((traveler) => passportStatus(traveler.passportExpiry, todayISO) !== "ok");
  const visaUploaded = data.docs.some((doc) => doc.kind === "visa");
  const insurance = nextBookingHasInsurance(nextTrip, data.docs);
  const balancePaid = !nextTrip || nextTrip.paidCents >= nextTrip.totalCents;
  const hasDocs = data.docs.length > 0;
  const dietarySent = Boolean(data.preferences.dietary) || data.travelers.some((traveler) => traveler.dietary);
  const readiness = [
    {
      key: "passport",
      done: !passportWarn,
      text: passportWarn ? t("overview.readiness.passportWarn") : t("overview.readiness.passportHint"),
    },
    {
      key: "visa",
      done: visaUploaded,
      text: visaUploaded ? t("overview.readiness.visaHint") : t("overview.readiness.visaTodo"),
    },
    {
      key: "insurance",
      done: insurance,
      text: insurance ? t("overview.readiness.insuranceHint") : t("overview.readiness.insuranceTodo"),
    },
    {
      key: "balance",
      done: balancePaid,
      text:
        balancePaid || !nextTrip || !nextDate
          ? t("overview.readiness.balanceHint")
          : t("overview.readiness.balanceDue", {
              date: formatDate(nextDate, locale),
              amount: formatPrice(nextTrip.totalCents - nextTrip.paidCents, { locale }),
            }),
    },
    {
      key: "documents",
      done: hasDocs,
      text: hasDocs ? t("overview.readiness.documentsHint") : t("overview.readiness.documentsTodo"),
    },
    {
      key: "dietary",
      done: dietarySent,
      text: dietarySent ? t("overview.readiness.dietaryHint") : t("overview.readiness.dietaryTodo"),
    },
    {
      key: "packing",
      done: false,
      text: t("overview.readiness.packingTodo"),
    },
  ];
  const readyCount = readiness.filter((item) => item.done).length;

  // Countdown
  let days = 0;
  let hours = 0;
  let minutes = 0;
  if (nextDate && now !== null) {
    const target = Date.parse(`${nextDate}T09:00:00Z`);
    const diff = Math.max(0, target - now);
    days = Math.floor(diff / 86_400_000);
    hours = Math.floor((diff % 86_400_000) / 3_600_000);
    minutes = Math.floor((diff % 3_600_000) / 60_000);
  }

  // Weather chips (mock, derived from the destination's climate for this month)
  const weatherDestination = nextTour
    ? data.destinations.find((destination) => destination.id === nextTour.destinationId)
    : undefined;
  const monthIndex = new Date().getMonth();
  const baseTemp = weatherDestination ? Math.round(weatherDestination.climate[monthIndex]?.tempC ?? 18) : 18;
  const weather = [
    { icon: Sun, temp: baseTemp },
    { icon: CloudSun, temp: baseTemp - 1 },
    { icon: CloudRain, temp: baseTemp - 3 },
  ];

  // Wishlist price drops + recommendations
  const wishTours = data.wishItems
    .map((item) => ({ item, tour: tourById.get(item.tourId) }))
    .filter((entry): entry is { item: WishlistItem; tour: Tour } => Boolean(entry.tour));
  const priceDrops = wishTours.filter((entry) => entry.tour.basePriceCents < entry.item.priceAtAddCents);
  const savedTourIds = new Set(data.wishItems.map((item) => item.tourId));
  const recommendations = data.tours
    .filter((tour) => tour.published && !savedTourIds.has(tour.id))
    .slice(0, 4);
  const seedTour = wishTours[0]?.tour ?? completedTours[0] ?? null;

  const threadForBooking = nextTrip
    ? data.threads.find((thread) => thread.bookingId === nextTrip.id) ?? data.threads[0]
    : data.threads[0];

  const stats = [
    { key: "tripsTaken", value: completed.length, series: [1, 2, 2, 3, 3, completed.length + 1] },
    { key: "countriesVisited", value: visitedCountries.size, series: [1, 1, 2, 2, 3, visitedCountries.size + 1] },
    { key: "nightsTravelled", value: nights, series: [4, 9, 12, 18, 22, Math.max(24, nights)] },
    { key: "rewardPoints", value: points, series: [200, 500, 900, 1400, 1900, points] },
  ] as const;

  return (
    <div>
      <PageHeader title={t("overview.title")} lede={t("overview.lede")} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* Next trip hero */}
        {nextTrip && nextTour ? (
          <section className="overflow-hidden rounded-[var(--radius-media)] border border-border bg-card shadow-sm">
            <div className="relative h-44 sm:h-52">
              <KarvanImage
                id={nextTour.images[0]!}
                locale={locale}
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="absolute inset-0 h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 text-white">
                <p className="text-overline text-white/80">{t("overview.nextTrip")}</p>
                <h2 className="mt-1 font-display text-2xl leading-tight sm:text-3xl">
                  {fa ? nextTour.title.fa : nextTour.title.en}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 font-sans text-xs text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {nextDate ? formatDate(nextDate, locale) : "—"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {fa ? nextTour.startCity.fa : nextTour.startCity.en}
                  </span>
                </div>
              </div>
              <div className="absolute end-4 top-4">
                <StatusPill status={nextTrip.status} />
              </div>
            </div>

            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-overline text-muted-foreground">{t("overview.countdown")}</p>
                  <div className="mt-1.5 flex items-center gap-3" aria-live="off">
                    {[
                      { value: days, label: t("overview.days") },
                      { value: hours, label: t("overview.hours") },
                      { value: minutes, label: t("overview.minutes") },
                    ].map((part) => (
                      <div key={part.label} className="text-center">
                        <span className="block min-w-14 rounded-[10px] bg-night px-2 py-1.5 font-mono text-xl text-night-foreground tabular">
                          {formatNumber(part.value, locale, { minimumIntegerDigits: 2 })}
                        </span>
                        <span className="mt-1 block font-sans text-[10px] uppercase tracking-wide text-muted-foreground">
                          {part.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-overline text-muted-foreground">{t("overview.weather")}</p>
                  <div className="mt-1.5 flex gap-2">
                    {weather.map((item, index) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={index}
                          className="flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 font-sans text-xs font-semibold"
                          aria-label={t("overview.weather")}
                        >
                          <Icon className="size-3.5 text-primary" aria-hidden="true" />
                          {formatNumber(item.temp, locale)}°
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/account/trips/${nextTrip.ref}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
                >
                  {t("overview.quickItinerary")}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
                <Link
                  href="/account/travelers"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted"
                >
                  <FileText className="size-4" aria-hidden="true" />
                  {t("overview.quickDocuments")}
                </Link>
                {!balancePaid ? (
                  <Link
                    href={`/account/trips/${nextTrip.ref}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted"
                  >
                    <CreditCard className="size-4" aria-hidden="true" />
                    {t("overview.quickPay")}
                  </Link>
                ) : null}
                {threadForBooking ? (
                  <Link
                    href={`/account/messages/${threadForBooking.slug}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    {t("overview.quickMessage")}
                  </Link>
                ) : null}
              </div>
            </div>
          </section>
        ) : (
          <EmptyState
            icon={<MapPin className="size-5" aria-hidden="true" />}
            title={t("overview.noTripTitle")}
            lede={t("overview.noTripLede")}
            action={
              <Link
                href="/tours"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
              >
                {t("overview.explore")}
              </Link>
            }
          />
        )}

        {/* Readiness */}
        <Panel title={t("overview.readiness.title")} subtitle={t("overview.readiness.subtitle")}>
          <div className="flex items-center gap-4">
            <ProgressRing value={readyCount / readiness.length} label={t("overview.readiness.progress", { done: readyCount, total: readiness.length })}>
              <span className="tabular">{formatNumber(readyCount, locale)}/{formatNumber(readiness.length, locale)}</span>
            </ProgressRing>
            <p className="font-sans text-sm font-semibold">
              {t("overview.readiness.progress", { done: readyCount, total: readiness.length })}
            </p>
          </div>
          <ul className="mt-4 flex flex-col gap-3">
            {readiness.map((item) => (
              <li key={item.key} className="flex items-start gap-2.5">
                {item.done ? (
                  <CheckCircle className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="font-sans text-sm font-medium">{t(`overview.readiness.${item.key}` as never)}</p>
                  <p className="font-sans text-xs text-muted-foreground">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Stats tiles */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Panel key={stat.key} className="flex items-center justify-between gap-3">
            <div>
              <p className="font-sans text-xs text-muted-foreground">{t(`overview.stats.${stat.key}` as never)}</p>
              <p className="mt-1 font-display text-3xl tabular">{formatNumber(stat.value, locale)}</p>
            </div>
            <Sparkline points={[...stat.series]} className="text-primary" />
          </Panel>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Stamps + map */}
        <Panel title={t("overview.stamps.title")} subtitle={t("overview.stamps.subtitle")}>
          {completedVenues.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("overview.stamps.empty")}</p>
          ) : (
            <>
              <div className="relative h-40 overflow-hidden rounded-[var(--radius-card)] border border-border bg-primary-soft/50">
                <div
                  className="absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                  aria-hidden="true"
                />
                {completedVenues.map((destination) => {
                  const left = ((destination.lng + 180) / 360) * 100;
                  const top = ((90 - destination.lat) / 180) * 100;
                  return (
                    <span
                      key={destination.id}
                      title={fa ? destination.name.fa : destination.name.en}
                      className="absolute inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border border-primary/30 bg-card px-2 py-0.5 font-sans text-[10px] font-semibold text-primary shadow-sm"
                      style={{ left: `${Math.min(92, Math.max(8, left))}%`, top: `${Math.min(88, Math.max(12, top))}%` }}
                    >
                      <MapPin className="size-3" aria-hidden="true" />
                      {destination.countryCode}
                    </span>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="font-sans text-xs text-muted-foreground">
                  {t("overview.stamps.visited", { count: formatNumber(visitedCountries.size, locale) })}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {completedVenues.map((destination) => (
                  <span
                    key={`stamp-${destination.id}`}
                    className="inline-flex size-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-primary/40 font-sans text-[9px] font-semibold uppercase text-primary"
                  >
                    <span className="text-xs">{destination.countryCode}</span>
                    <span className="max-w-14 truncate px-1">{fa ? destination.name.fa : destination.name.en}</span>
                  </span>
                ))}
              </div>
            </>
          )}
        </Panel>

        {/* Price drops */}
        <Panel title={t("overview.priceDrops.title")} subtitle={t("overview.priceDrops.subtitle")}>
          {priceDrops.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("overview.priceDrops.empty")}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {priceDrops.slice(0, 3).map(({ item, tour }) => (
                <li key={item.id} className="flex items-center gap-3 rounded-[var(--radius-control)] border border-border p-2.5">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
                    <TrendingDown className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-sm font-semibold">{fa ? tour.title.fa : tour.title.en}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {t("overview.priceDrops.was")} {formatPrice(item.priceAtAddCents, { locale })} ·{" "}
                      {t("overview.priceDrops.now")} {formatPrice(tour.basePriceCents, { locale })}
                    </p>
                  </div>
                  <Link
                    href={`/tours/${tour.slug}`}
                    className="shrink-0 font-sans text-xs font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    {t("overview.priceDrops.view")}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recommendations */}
      <section className="mt-5">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">{t("overview.recommendations.title")}</h2>
            <p className="font-sans text-sm text-muted-foreground">{t("overview.recommendations.subtitle")}</p>
          </div>
          <Link href="/tours" className="font-sans text-sm font-semibold text-primary hover:underline">
            {t("common.viewAll")}
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {recommendations.map((tour) => (
            <Link
              key={tour.id}
              href={`/tours/${tour.slug}`}
              className="group overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <div className="relative h-32">
                <KarvanImage
                  id={tour.images[0]!}
                  locale={locale}
                  fill
                  sizes="(max-width: 640px) 100vw, 25vw"
                  className="absolute inset-0 h-full w-full"
                />
              </div>
              <div className="p-3">
                <p className="truncate font-sans text-sm font-semibold">{fa ? tour.title.fa : tour.title.en}</p>
                <p className="mt-1 font-sans text-xs text-muted-foreground">
                  {formatNumber(tour.durationDays, locale)} {t("common.days")} ·{" "}
                  {formatPrice(tour.basePriceCents, { locale })}
                </p>
              </div>
            </Link>
          ))}
        </div>
        {seedTour ? (
          <p className="mt-2 font-sans text-xs text-muted-foreground">
            {t("overview.recommendations.because", { tour: fa ? seedTour.title.fa : seedTour.title.en })}
          </p>
        ) : null}
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Activity */}
        <Panel title={t("overview.activity.title")}>
          {data.notifications.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("overview.activity.empty")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {data.notifications.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    {item.kind === "payment" ? (
                      <CreditCard className="size-4" aria-hidden="true" />
                    ) : item.kind === "deal" ? (
                      <Heart className="size-4" aria-hidden="true" />
                    ) : (
                      <Bell className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-sm">{fa ? item.title.fa : item.title.en}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {formatDate(item.createdAt.slice(0, 10), locale)}
                    </p>
                  </div>
                  {!item.read ? <span className="mt-1.5 size-2 rounded-full bg-highlight" aria-hidden="true" /> : null}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Referral card */}
        <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-night p-6 text-night-foreground shadow-sm">
          <div className="absolute -end-10 -top-10 size-40 rounded-full bg-[var(--accent)]/25 blur-2xl" aria-hidden="true" />
          <h2 className="font-display text-2xl">{t("overview.referral.title")}</h2>
          <p className="mt-1.5 font-sans text-sm text-night-foreground/80">{t("overview.referral.subtitle")}</p>
          <p className="mt-4 font-mono text-sm tracking-wide">{t("overview.referral.note", { code: "SARA-KARVAN" })}</p>
          <Link
            href="/account/rewards"
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent)] px-4 font-sans text-sm font-semibold text-accent-foreground hover:brightness-105"
          >
            {t("overview.referral.cta")}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
          <p className="mt-4 font-sans text-[11px] text-night-foreground/60">
            {t("tier.toNext", {
              points: formatNumber(tier.pointsToNext, locale),
              tier: tier.next ? t("tier.nomadElite") : t("tier.maxTier"),
            })}
          </p>
        </div>
      </div>

    </div>
  );
}

function nextBookingHasInsurance(
  booking: Booking | null,
  docs: { kind: string }[],
): boolean {
  if (booking?.extraIds?.some((id) => id.includes("insurance"))) return true;
  return docs.some((doc) => doc.kind === "insurance");
}
