"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  CreditCard,
  Gift,
  Globe,
  Heart,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plane,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  Ticket,
  User,
  Users,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { api } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { formatNumber, getCurrency } from "@/lib/format";
import { nextTierInfo, tierForPoints } from "@/lib/account/logic";
import { useAccountQuery, ACCOUNT_CUSTOMER_ID } from "./ui";
import { cn } from "@/lib/cn";

/** Stable subscribe function for the hydration guard. */
const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const NAV = [
  { href: "/account", key: "overview", icon: LayoutDashboard },
  { href: "/account/trips", key: "trips", icon: Plane },
  { href: "/account/wishlist", key: "wishlist", icon: Heart },
  { href: "/account/payments", key: "payments", icon: CreditCard },
  { href: "/account/rewards", key: "rewards", icon: Gift },
  { href: "/account/reviews", key: "reviews", icon: Star },
  { href: "/account/travelers", key: "travelers", icon: Users },
  { href: "/account/messages", key: "messages", icon: MessageCircle },
  { href: "/account/notifications", key: "notifications", icon: Bell },
] as const;

const SETTINGS_NAV = [
  { href: "/account/settings/profile", key: "profile", icon: User, short: "settings" },
  { href: "/account/settings/security", key: "security", icon: Shield, short: "security" },
  { href: "/account/settings/preferences", key: "preferences", icon: SlidersHorizontal, short: "preferences" },
  { href: "/account/settings/privacy", key: "privacy", icon: Lock, short: "privacy" },
] as const;

const MOBILE_NAV = [
  { href: "/account", key: "overview", icon: LayoutDashboard },
  { href: "/account/trips", key: "trips", icon: Plane },
  { href: "/account/wishlist", key: "wishlist", icon: Heart },
  { href: "/account/messages", key: "messages", icon: MessageCircle },
  { href: "/account/settings/profile", key: "settings", icon: Settings },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/account") return pathname === "/account" || pathname === "/account/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The traveler-area shell (brief §9): its own app layout with no marketing
 * header or footer. The session lives in zustand (persisted), so the shell waits
 * for hydration before deciding between the shell and the sign-in prompt.
 */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession((state) => state.session);
  const signOut = useSession((state) => state.signOut);
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const enabled = hydrated && session?.role === "traveler";
  const account = useAccountQuery(
    async () => {
      if (!enabled) return null;
      const [entries, notifications, profile, threads] = await Promise.all([
        api.rewards.entries(ACCOUNT_CUSTOMER_ID),
        api.notifications.list(ACCOUNT_CUSTOMER_ID),
        api.settings.profile(ACCOUNT_CUSTOMER_ID),
        api.messages.threads(ACCOUNT_CUSTOMER_ID),
      ]);
      return { entries, notifications, profile, threads };
    },
    [enabled, pathname],
  );

  const points = (account.data?.entries ?? []).reduce((sum, entry) => sum + entry.points, 0);
  const tier = nextTierInfo(points);
  const unreadCount = (account.data?.notifications ?? []).filter((item) => !item.read).length;
  const unreadThreads = (account.data?.threads ?? []).filter((item) => item.unread).length;
  const displayName = account.data?.profile
    ? `${account.data.profile.firstName} ${account.data.profile.lastName}`
    : (session?.name ?? "");
  const currency = getCurrency(locale === "fa" ? "IRT" : "USD");

  const tierLabel = (id: string) =>
    id === "nomad-elite" ? t("tier.nomadElite") : t(`tier.${id}` as never);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/account/trips?q=${encodeURIComponent(trimmed)}` : "/account/trips");
  }

  function switchLocale() {
    router.replace(pathname, { locale: locale === "fa" ? "en" : "fa" });
  }

  function handleSignOut() {
    signOut();
    router.push("/");
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="font-sans text-sm text-muted-foreground">{t("loading")}</span>
      </div>
    );
  }

  if (!session || session.role !== "traveler") {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
            <Link href="/" className="font-display text-xl">
              Karvan
            </Link>
            <button
              type="button"
              onClick={switchLocale}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <Globe className="size-3.5" aria-hidden="true" />
              {locale === "fa" ? "EN" : "فا"}
            </button>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="w-full max-w-md rounded-[var(--radius-card)] border border-border bg-card p-7 text-center shadow-sm">
            <span className="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Lock className="size-5" aria-hidden="true" />
            </span>
            <h1 className="font-display text-2xl leading-tight">{t("gate.title")}</h1>
            <p className="mt-2 font-sans text-sm text-muted-foreground">{t("gate.lede")}</p>
            {session && session.role !== "traveler" ? (
              <p className="mt-3 rounded-[var(--radius-control)] bg-warning/10 px-3 py-2 font-sans text-xs text-warning">
                {t("gate.wrongRole")}
              </p>
            ) : null}
            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {t("gate.signIn")}
              </Link>
              {session?.role === "admin" ? (
                <Link
                  href="/admin"
                  className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] border border-border px-5 font-sans text-sm font-semibold hover:bg-muted"
                >
                  {t("gate.adminLink")}
                </Link>
              ) : null}
              <Link
                href="/"
                className="inline-flex min-h-9 items-center justify-center font-sans text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                {t("gate.home")}
              </Link>
            </div>
            <p className="mt-5 font-sans text-[11px] text-muted-foreground">{t("gate.demoHint")}</p>
          </div>
        </main>
      </div>
    );
  }

  const sidebarWidth = collapsed ? "w-[76px]" : "w-64";

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-e border-border bg-card transition-[width] duration-200 lg:flex",
          sidebarWidth,
        )}
        aria-label={t("nav.mainLabel")}
      >
        <div className={cn("flex h-16 items-center border-b border-border px-4", collapsed && "justify-center px-2")}>
          <Link href="/account" className="flex items-center gap-2 font-display text-xl">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              K
            </span>
            {!collapsed ? <span>{t("title")}</span> : null}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <ul className="flex flex-col gap-0.5">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              const badge =
                item.key === "notifications" ? unreadCount : item.key === "messages" ? unreadThreads : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={collapsed ? t(`nav.${item.key}` as never) : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-3 rounded-[10px] px-3 py-2 font-sans text-sm font-medium transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
                      collapsed && "justify-center px-2",
                      active
                        ? "bg-primary-soft text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? <span className="flex-1 truncate">{t(`nav.${item.key}` as never)}</span> : null}
                    {badge > 0 ? (
                      <span
                        className={cn(
                          "inline-flex min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 py-0.5 font-sans text-[10px] font-semibold text-highlight-foreground",
                          collapsed && "absolute",
                        )}
                      >
                        {formatNumber(badge, locale)}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-4">
            {!collapsed ? (
              <p className="px-3 pb-1 font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("nav.settings")}
              </p>
            ) : null}
            <ul className="flex flex-col gap-0.5">
              {SETTINGS_NAV.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? t(`nav.${item.key}` as never) : undefined}
                      className={cn(
                        "flex min-h-10 items-center gap-3 rounded-[10px] px-3 py-2 font-sans text-sm font-medium transition-colors",
                        "focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
                        collapsed && "justify-center px-2",
                        active
                          ? "bg-primary-soft text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {!collapsed ? t(`nav.${item.key}` as never) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Sidebar footer: tier card + referral shortcut */}
        <div className="border-t border-border p-3">
          {!collapsed ? (
            <div className="rounded-[var(--radius-card)] border border-border bg-muted/40 p-3">
              <div className="flex items-center gap-3">
                <RingMini value={tier.progress} />
                <div className="min-w-0">
                  <p className="font-sans text-xs font-semibold text-foreground">
                    {tierLabel(tier.current.id)}
                  </p>
                  <p className="font-sans text-[11px] text-muted-foreground tabular">
                    {t("tier.points", { points: formatNumber(points, locale) })}
                  </p>
                  <p className="font-sans text-[11px] text-muted-foreground">
                    {tier.next
                      ? t("tier.toNext", {
                          points: formatNumber(tier.pointsToNext, locale),
                          tier: tierLabel(tier.next.id),
                        })
                      : t("tier.maxTier")}
                  </p>
                </div>
              </div>
              <Link
                href="/account/rewards"
                className="mt-3 inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold text-primary underline-offset-2 hover:underline"
              >
                <Gift className="size-3.5" aria-hidden="true" />
                {t("tier.referral")}
              </Link>
            </div>
          ) : (
            <Link
              href="/account/rewards"
              title={t("tier.referral")}
              className="flex min-h-10 items-center justify-center rounded-[10px] text-primary hover:bg-muted"
            >
              <Gift className="size-4" aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className="mt-2 flex min-h-9 w-full items-center justify-center gap-2 rounded-[10px] font-sans text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="size-4" aria-hidden="true" />
                {t("nav.collapse")}
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
          <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] lg:hidden"
              aria-label={t("nav.openMenu")}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>

            <form onSubmit={submitSearch} className="relative hidden min-w-0 flex-1 md:block md:max-w-sm" role="search">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("topbar.searchPlaceholder")}
                aria-label={t("topbar.search")}
                className="min-h-10 w-full rounded-full border border-input bg-background ps-9 pe-3 font-sans text-sm placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </form>

            <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={switchLocale}
                aria-label={`${locale === "fa" ? "EN" : "فا"} · ${t("topbar.language")}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-2.5 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                <Globe className="size-3.5" aria-hidden="true" />
                {locale === "fa" ? "EN" : "فا"}
              </button>
              <span
                className="hidden min-h-9 items-center rounded-full border border-border px-2.5 font-sans text-xs font-semibold text-muted-foreground sm:inline-flex"
                title={currency.label[locale === "fa" ? "fa" : "en"]}
              >
                {currency.code}
              </span>
              <Link
                href="/account/notifications"
                className="relative inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
              >
                <span className="sr-only">{unreadCount > 0 ? `${t("topbar.notifications")} (${unreadCount > 9 ? "9+" : formatNumber(unreadCount, locale)})` : t("topbar.notifications")}</span>
                <Bell className="size-4.5" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span aria-hidden="true" className="absolute end-1.5 top-1.5 inline-flex size-4 items-center justify-center rounded-full bg-highlight font-sans text-[9px] font-bold text-highlight-foreground">
                    {unreadCount > 9 ? "9+" : formatNumber(unreadCount, locale)}
                  </span>
                ) : null}
              </Link>
              <Link
                href="/tours"
                className="hidden min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground shadow-sm hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] sm:inline-flex"
              >
                <Ticket className="size-4" aria-hidden="true" />
                {t("topbar.bookTrip")}
              </Link>

              <details className="relative">
                <summary
                  className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 rounded-full border border-border py-1 pe-2 ps-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)] [&::-webkit-details-marker]:hidden"
                  aria-label={`${displayName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "S"} · ${t("topbar.menu")}`}
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft font-sans text-xs font-semibold text-primary">
                    {displayName
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase() || "S"}
                  </span>
                  <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </summary>
                <div className="absolute end-0 top-12 z-40 w-60 rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-lg">
                  <div className="border-b border-border px-3 pb-2 pt-1">
                    <p className="font-sans text-[11px] text-muted-foreground">{t("topbar.signedInAs")}</p>
                    <p className="truncate font-sans text-sm font-semibold">{displayName}</p>
                    <p className="truncate font-sans text-xs text-muted-foreground">{session.email}</p>
                  </div>
                  <div className="flex flex-col py-1">
                    <Link
                      href="/account/settings/profile"
                      className="flex min-h-9 items-center gap-2 rounded-lg px-3 font-sans text-sm hover:bg-muted"
                    >
                      <User className="size-4" aria-hidden="true" />
                      {t("nav.profile")}
                    </Link>
                    <Link
                      href="/account/settings/preferences"
                      className="flex min-h-9 items-center gap-2 rounded-lg px-3 font-sans text-sm hover:bg-muted"
                    >
                      <Settings className="size-4" aria-hidden="true" />
                      {t("nav.settings")}
                    </Link>
                    <Link
                      href="/"
                      className="flex min-h-9 items-center gap-2 rounded-lg px-3 font-sans text-sm hover:bg-muted"
                    >
                      <BookOpen className="size-4" aria-hidden="true" />
                      {t("backToSite")}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex min-h-9 w-full items-center gap-2 rounded-lg px-3 font-sans text-sm text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    {t("topbar.signOut")}
                  </button>
                </div>
              </details>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t("nav.closeMenu")}
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <div className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col border-e border-border bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="font-display text-xl">{t("title")}</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t("nav.closeMenu")}
                className="inline-flex size-10 items-center justify-center rounded-full hover:bg-muted"
              >
                <Check className="size-4 rotate-45" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-2">
              <ul className="flex flex-col gap-0.5">
                {[...NAV, ...SETTINGS_NAV].map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex min-h-10 items-center gap-3 rounded-[10px] px-3 py-2 font-sans text-sm font-medium",
                          active ? "bg-primary-soft text-primary" : "text-muted-foreground hover:bg-muted",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        {t(`nav.${item.key}` as never)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      ) : null}

      {/* Mobile bottom tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden"
        aria-label={t("nav.mainLabel")}
      >
        <ul className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 font-sans text-[10px] font-medium",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {item.key === "settings" ? t("nav.settings") : t(`nav.${item.key}` as never)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function RingMini({ value }: { value: number }) {
  const size = 40;
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(1, value)));
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className="stroke-[var(--accent)]"
      />
    </svg>
  );
}

/** Shared small helper so tier names stay in sync anywhere in the account area. */
export function tierDisplayName(
  id: string,
  t: (key: never) => string,
): string {
  return id === "nomad-elite" ? t("tier.nomadElite" as never) : t(`tier.${id}` as never);
}

/** Re-export to keep a single source for account page metadata names. */
export const ACCOUNT_ICONS = { MessagesSquare, Star, User };
export { tierForPoints };
