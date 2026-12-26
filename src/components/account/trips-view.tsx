"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Calendar, Compass, MapPin, Plane, Users } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import { totalPartySize } from "@/lib/account/logic";
import { KarvanImage } from "@/components/media/karvan-image";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/card";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  PillTabs,
  Select,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";
import type { Booking, Tour } from "@/lib/schemas";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type TabId = "upcoming" | "past" | "cancelled" | "requests";
type PaymentFilter = "all" | "paid" | "balance";
type SortId = "soonest" | "recent" | "price";

interface TripsData {
  bookings: Booking[];
  tours: Tour[];
  departureDates: Record<string, string>;
}

export function TripsView({ initialQuery = "" }: { initialQuery?: string }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const fa = locale === "fa";
  const router = useRouter();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [tab, setTab] = React.useState<TabId>("upcoming");
  const [search, setSearch] = React.useState(initialQuery);
  const [payment, setPayment] = React.useState<PaymentFilter>("all");
  const [sort, setSort] = React.useState<SortId>("soonest");

  const query = useAccountQuery<TripsData | null>(async () => {
    if (!hydrated) return null;
    const [bookings, toursPage] = await Promise.all([
      api.bookings.list(ACCOUNT_CUSTOMER_ID),
      api.tours.list({ pageSize: 100 }),
    ]);
    const tourIds = Array.from(new Set(bookings.map((booking) => booking.tourId)));
    const depLists = await Promise.all(tourIds.map((id) => api.tours.departures(id)));
    const departureDates: Record<string, string> = {};
    for (const list of depLists) for (const dep of list) departureDates[dep.id] = dep.startDate;
    return { bookings, tours: toursPage.items, departureDates };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { bookings, tours, departureDates } = query.data;
  const todayISO = new Date().toISOString().slice(0, 10);
  const tourById = new Map(tours.map((tour) => [tour.id, tour]));
  const dateOf = (booking: Booking) =>
    booking.departureId ? (departureDates[booking.departureId] ?? null) : null;

  const buckets: Record<Exclude<TabId, "requests">, Booking[]> = {
    upcoming: bookings.filter((booking) => {
      if (booking.status === "cancelled" || booking.status === "completed") return false;
      const date = dateOf(booking);
      return !date || date >= todayISO;
    }),
    past: bookings.filter((booking) => {
      if (booking.status === "completed") return true;
      if (booking.status === "cancelled") return false;
      const date = dateOf(booking);
      return Boolean(date && date < todayISO);
    }),
    cancelled: bookings.filter((booking) => booking.status === "cancelled"),
  };

  const activeList = tab === "requests" ? [] : [...(buckets[tab] ?? [])];
  const filtered = activeList
    .filter((booking) => {
      if (payment === "paid") return booking.paidCents >= booking.totalCents;
      if (payment === "balance") return booking.paidCents < booking.totalCents;
      return true;
    })
    .filter((booking) => {
      const needle = search.trim().toLowerCase();
      if (!needle) return true;
      const tour = tourById.get(booking.tourId);
      return (
        booking.ref.toLowerCase().includes(needle) ||
        (tour ? `${tour.title.en} ${tour.title.fa}`.toLowerCase().includes(needle) : false)
      );
    })
    .sort((a, b) => {
      if (sort === "recent") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "price") return b.totalCents - a.totalCents;
      return (dateOf(a) ?? "9999").localeCompare(dateOf(b) ?? "9999");
    });

  const tabs = [
    { id: "upcoming", label: t("trips.tabUpcoming"), count: buckets.upcoming.length },
    { id: "past", label: t("trips.tabPast"), count: buckets.past.length },
    { id: "cancelled", label: t("trips.tabCancelled"), count: buckets.cancelled.length },
    { id: "requests", label: t("trips.tabRequests"), count: 1 },
  ];

  return (
    <div>
      <PageHeader title={t("trips.title")} lede={t("trips.lede")} />

      <div className="mb-4 flex flex-col gap-3">
        <PillTabs tabs={tabs} active={tab} onChange={(id) => setTab(id as TabId)} ariaLabel={t("trips.title")} />
        {tab !== "requests" ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("trips.searchPlaceholder")}
              aria-label={t("common.search")}
              className="min-h-11 w-full flex-1 rounded-[var(--radius-control)] border border-input bg-card px-3.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
            <div className="flex gap-2">
              <Select
                aria-label={t("trips.payment")}
                value={payment}
                onChange={(value) => setPayment(value as PaymentFilter)}
                options={[
                  { value: "all", label: t("trips.filterAll") },
                  { value: "paid", label: t("trips.filterPaid") },
                  { value: "balance", label: t("trips.filterBalance") },
                ]}
                className="w-auto min-w-36"
              />
              <Select
                aria-label={t("common.status")}
                value={sort}
                onChange={(value) => setSort(value as SortId)}
                options={[
                  { value: "soonest", label: t("trips.sortSoonest") },
                  { value: "recent", label: t("trips.sortRecent") },
                  { value: "price", label: t("trips.sortPrice") },
                ]}
                className="w-auto min-w-36"
              />
            </div>
          </div>
        ) : null}
      </div>

      {tab === "requests" ? (
        <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-overline text-muted-foreground">{t("trips.tabRequests")}</p>
              <h2 className="mt-1 font-display text-xl">Japan &amp; Korea in spring</h2>
              <p className="mt-1 font-sans text-sm text-muted-foreground">{t("trips.requestLede")}</p>
            </div>
            <StatusPill status="signed-up" label={t("trips.requestStatus")} className="bg-primary-soft text-primary" />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 font-sans text-sm sm:grid-cols-4">
            <div>
              <dt className="text-[11px] text-muted-foreground">{t("trips.requestTravelers")}</dt>
              <dd className="font-semibold tabular">{formatNumber(2, locale)}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted-foreground">{t("trips.requestBudget")}</dt>
              <dd className="font-semibold tabular">{formatPrice(900_000, { locale })}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted-foreground">{t("common.from")}</dt>
              <dd className="font-semibold">IKA</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted-foreground">{t("common.status")}</dt>
              <dd>
                <StatusPill status="pending" />
              </dd>
            </div>
          </dl>
          <div className="mt-4">
            <Button variant="outline" size="sm" onClick={() => router.push("/plan-a-trip")}>
              {t("overview.explore")}
            </Button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Compass className="size-5" aria-hidden="true" />}
          title={t("trips.emptyTitle")}
          lede={t("trips.emptyLede")}
          action={
            <Link
              href="/tours"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground"
            >
              {t("trips.explore")}
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((booking) => {
            const tour = tourById.get(booking.tourId);
            const date = dateOf(booking);
            const paidPct =
              booking.totalCents > 0 ? Math.min(100, Math.round((booking.paidCents / booking.totalCents) * 100)) : 0;
            const balanceDue = booking.paidCents < booking.totalCents;
            const party = totalPartySize(booking);
            const nextAction =
              booking.status === "completed"
                ? { href: "/account/reviews", label: t("trips.nextActionReview") }
                : balanceDue && booking.status !== "cancelled"
                  ? { href: `/account/trips/${booking.ref}`, label: t("trips.nextActionPay") }
                  : { href: `/account/trips/${booking.ref}`, label: t("trips.nextActionView") };
            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-sm"
              >
                <Link href={`/account/trips/${booking.ref}`} className="block">
                  <div className="relative h-36">
                    {tour ? (
                      <KarvanImage
                        id={tour.images[0]!}
                        locale={locale}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="absolute inset-0 h-full w-full"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-muted" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                    <div className="absolute end-3 top-3">
                      <StatusPill status={booking.status} />
                    </div>
                    <div className="absolute inset-x-4 bottom-3 text-white">
                      <p className="font-mono text-[11px] tracking-wide opacity-85">{booking.ref}</p>
                      <h2 className="font-display text-xl leading-tight">
                        {tour ? (fa ? tour.title.fa : tour.title.en) : booking.tourId}
                      </h2>
                    </div>
                  </div>
                </Link>
                <div className="p-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5" aria-hidden="true" />
                      {date ? formatDate(date, locale) : "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" aria-hidden="true" />
                      {formatNumber(party, locale)} {t("common.travelers")}
                    </span>
                    {tour ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {fa ? tour.startCity.fa : tour.startCity.en}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between font-sans text-xs">
                      <span className="text-muted-foreground">{t("trips.payment")}</span>
                      <span className="tabular font-medium">
                        {t("trips.paidOf", {
                          paid: formatPrice(booking.paidCents, { locale }),
                          total: formatPrice(booking.totalCents, { locale }),
                        })}
                      </span>
                    </div>
                    <Progress
                      value={paidPct}
                      label={t("trips.payment")}
                      className={paidPct >= 100 ? "[&>div]:bg-success" : undefined}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={nextAction.href}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
                    >
                      {nextAction.label}
                      <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/account/trips/${booking.ref}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted"
                    >
                      <Plane className="size-4" aria-hidden="true" />
                      {t("trips.nextActionView")}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
