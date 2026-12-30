"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Banknote,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Command,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  Globe,
  Handshake,
  Hotel,
  Keyboard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  PieChart,
  Plane,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Sparkles,
  Star,
  Tag,
  UserCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { useAdminUi } from "@/stores/admin-store";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { AdminActionItem, AdminSearchResult, AdminSearchScope } from "@/lib/schemas/admin";
import { cn } from "@/lib/cn";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/** Routes that exist today. Anything else renders as a "Soon" item (no 404). */
const READY_PATHS = new Set([
  "/admin",
  "/admin/bookings",
  "/admin/bookings/calendar",
  "/admin/bookings/board",
  "/admin/bookings/new",
  "/admin/departures",
  "/admin/departures/calendar",
  "/admin/tours",
  "/admin/tours/new",
  "/admin/destinations",
  "/admin/extras",
  "/admin/stays",
  "/admin/customers",
  "/admin/customers/new",
  "/admin/customers/segments",
  "/admin/payments",
  "/admin/refunds",
  "/admin/invoices",
  "/admin/leads",
  "/admin/reviews",
  "/admin/support",
  "/admin/suppliers",
  "/admin/guides",
  "/admin/agents",
  "/admin/promotions",
  "/admin/promotions/new",
  "/admin/gift-cards",
  "/admin/referrals",
  "/admin/banners",
  "/admin/payouts",
  "/admin/finance/reports",
  "/admin/content/journal",
  "/admin/content/pages",
  "/admin/content/faqs",
  "/admin/content/media",
  "/admin/reports",
]);

/** Booking and departure detail pages are real routes too, matched by prefix. */
function isReadyHref(href: string): boolean {
  return (
    READY_PATHS.has(href) ||
    href.startsWith("/admin/bookings/") ||
    href.startsWith("/admin/departures/") ||
    href.startsWith("/admin/tours/") ||
    href.startsWith("/admin/destinations/") ||
    href.startsWith("/admin/customers/") ||
    href.startsWith("/admin/invoices/") ||
    href.startsWith("/admin/leads/") ||
    href.startsWith("/admin/support/") ||
    href.startsWith("/admin/suppliers/") ||
    href.startsWith("/admin/content/journal/") ||
    href.startsWith("/admin/settings/")
  );
}

interface NavItem {
  href: string;
  key: string;
  icon: LucideIcon;
  badge?: "refunds";
}

const NAV_GROUPS: { key: string; items: NavItem[] }[] = [
  {
    key: "overview",
    items: [
      { href: "/admin", key: "dashboard", icon: LayoutDashboard },
      { href: "/admin/reports", key: "reports", icon: PieChart },
    ],
  },
  {
    key: "operations",
    items: [
      { href: "/admin/bookings", key: "bookings", icon: ClipboardList },
      { href: "/admin/departures", key: "departures", icon: CalendarDays },
      { href: "/admin/leads", key: "leads", icon: Handshake },
    ],
  },
  {
    key: "catalog",
    items: [
      { href: "/admin/tours", key: "tours", icon: Plane },
      { href: "/admin/destinations", key: "destinations", icon: MapPin },
      { href: "/admin/extras", key: "extras", icon: Sparkles },
      { href: "/admin/stays", key: "stays", icon: Hotel },
    ],
  },
  {
    key: "customers",
    items: [
      { href: "/admin/customers", key: "customers", icon: Users },
      { href: "/admin/reviews", key: "reviews", icon: Star },
      { href: "/admin/support", key: "support", icon: LifeBuoy },
    ],
  },
  {
    key: "partners",
    items: [
      { href: "/admin/suppliers", key: "suppliers", icon: Building2 },
      { href: "/admin/guides", key: "guides", icon: UserCheck },
      { href: "/admin/agents", key: "agents", icon: Share2 },
    ],
  },
  {
    key: "marketing",
    items: [
      { href: "/admin/promotions", key: "promotions", icon: Percent },
      { href: "/admin/gift-cards", key: "giftCards", icon: Gift },
      { href: "/admin/referrals", key: "referrals", icon: Share2 },
      { href: "/admin/banners", key: "banners", icon: Megaphone },
    ],
  },
  {
    key: "finance",
    items: [
      { href: "/admin/payments", key: "payments", icon: CreditCard },
      { href: "/admin/refunds", key: "refunds", icon: RotateCcw, badge: "refunds" },
      { href: "/admin/invoices", key: "invoices", icon: FileText },
      { href: "/admin/payouts", key: "payouts", icon: Banknote },
      { href: "/admin/finance/reports", key: "financeReports", icon: PieChart },
    ],
  },
  {
    key: "content",
    items: [{ href: "/admin/content/journal", key: "contentJournal", icon: Newspaper }],
  },
  {
    key: "settings",
    items: [{ href: "/admin/settings/general", key: "settings", icon: Settings }],
  },
];

const SEGMENT_KEYS: Record<string, string> = {
  reports: "reports",
  bookings: "bookings",
  departures: "departures",
  leads: "leads",
  tours: "tours",
  destinations: "destinations",
  extras: "extras",
  stays: "stays",
  customers: "customers",
  reviews: "reviews",
  support: "support",
  suppliers: "suppliers",
  guides: "guides",
  agents: "agents",
  promotions: "promotions",
  "gift-cards": "giftCards",
  referrals: "referrals",
  banners: "banners",
  payments: "payments",
  refunds: "refunds",
  invoices: "invoices",
  payouts: "payouts",
  finance: "financeReports",
  content: "contentJournal",
  settings: "settings",
  calendar: "calendar",
  board: "board",
  new: "newBooking",
};

const SEARCH_SCOPES: { id: AdminSearchScope; key: string }[] = [
  { id: "all", key: "all" },
  { id: "booking", key: "booking" },
  { id: "customer", key: "customer" },
  { id: "tour", key: "tour" },
  { id: "invoice", key: "invoice" },
];

const QUICK_CREATE: { key: string; icon: LucideIcon; href: string }[] = [
  { key: "booking", icon: ClipboardList, href: "/admin/bookings/new" },
  { key: "tour", icon: Plane, href: "/admin/tours/new" },
  { key: "customer", icon: Users, href: "/admin/customers/new" },
  { key: "coupon", icon: Tag, href: "/admin/promotions/new" },
  { key: "invoice", icon: FileText, href: "/admin/invoices/new" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin" || pathname === "/admin/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession((state) => state.session);
  const signOut = useSession((state) => state.signOut);
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const collapsed = useAdminUi((state) => state.collapsed);
  const toggleCollapsed = useAdminUi((state) => state.toggleCollapsed);
  const range = useAdminUi((state) => state.range);
  const setRange = useAdminUi((state) => state.setRange);

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [menuQuery, setMenuQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [actions, setActions] = React.useState<AdminActionItem[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [scope, setScope] = React.useState<AdminSearchScope>("all");
  const [results, setResults] = React.useState<AdminSearchResult[]>([]);
  const [searching, setSearching] = React.useState(false);

  /* Keyboard: ⌘K search, ? shortcuts, g d dashboard, Esc closes (brief §10.1). */
  React.useEffect(() => {
    let lastG = 0;
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
        return;
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setShortcutsOpen(false);
        setMobileOpen(false);
        setNotificationsOpen(false);
        return;
      }
      if (typing) return;
      if (event.key === "?") {
        setShortcutsOpen(true);
        return;
      }
      if (event.key.toLowerCase() === "g") {
        lastG = Date.now();
        return;
      }
      if (Date.now() - lastG < 1200) {
        const key = event.key.toLowerCase();
        if (key === "d") {
          lastG = 0;
          router.push("/admin");
        } else if (key === "b") {
          lastG = 0;
          router.push("/admin/bookings");
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  /* Global search runs over the seeded db, debounced. */
  React.useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    // Every setState runs from the timer callback, never synchronously in the
    // effect body (react-hooks/set-state-in-effect, L-008).
    const timer = window.setTimeout(() => {
      if (trimmed.length < 2) {
        setResults([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      api.admin
        .search(trimmed, scope)
        .then((rows) => {
          setResults(rows);
          setSearching(false);
        })
        .catch(() => {
          setResults([]);
          setSearching(false);
        });
    }, trimmed.length < 2 ? 0 : 200);
    return () => window.clearTimeout(timer);
  }, [query, scope, searchOpen]);

  function toggleNotifications() {
    setNotificationsOpen((value) => !value);
    if (actions === null) {
      api.admin
        .dashboard("7d")
        .then((data) => setActions(data.actions))
        .catch(() => setActions([]));
    }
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

  if (!session || session.role !== "admin") {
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
            <h1 className="font-display text-2xl leading-tight">{t("gate.title")}</h1>
            <p className="mt-2 font-sans text-sm text-muted-foreground">{t("gate.lede")}</p>
            {session && session.role !== "admin" ? (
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
              <Link
                href="/"
                className="inline-flex min-h-9 items-center justify-center font-sans text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                {t("gate.home")}
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const displayName = session.name;
  const pendingRefunds = actions?.find((item) => item.key === "refunds")?.count ?? 0;
  const filteredQuery = menuQuery.trim().toLowerCase();
  const sidebarWidth = collapsed ? "w-[76px]" : "w-64";

  const segments = pathname.split("/").filter(Boolean).slice(1);
  const breadcrumbs = segments.map((segment, index) => ({
    label: SEGMENT_KEYS[segment] ? t(`nav.${SEGMENT_KEYS[segment]}` as never) : decodeURIComponent(segment),
    href: `/admin/${segments.slice(0, index + 1).join("/")}`,
    last: index === segments.length - 1,
  }));

  function navItems() {
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        filteredQuery ? t(`nav.${item.key}` as never).toLowerCase().includes(filteredQuery) : true,
      ),
    })).filter((group) => group.items.length > 0);
  }

  function renderNavItem(item: NavItem) {
    const active = isActive(pathname, item.href);
    const ready = isReadyHref(item.href);
    const Icon = item.icon;
    const label = t(`nav.${item.key}` as never);
    const badge = item.badge === "refunds" && pendingRefunds > 0 ? pendingRefunds : 0;
    const className = cn(
      "flex min-h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 font-sans text-sm font-medium transition-colors",
      collapsed && "justify-center px-2",
      ready
        ? active
          ? "bg-primary-soft text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
        : "cursor-default text-muted-foreground/60",
    );
    const content = (
      <>
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {!collapsed ? <span className="flex-1 truncate text-start">{label}</span> : null}
        {!collapsed && badge > 0 ? (
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 py-0.5 font-sans text-[10px] font-semibold text-highlight-foreground">
            {badge}
          </span>
        ) : null}
        {!collapsed && !ready ? (
          <span className="rounded-full bg-muted px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("nav.soon")}
          </span>
        ) : null}
      </>
    );
    return ready ? (
      <Link
        href={item.href}
        title={collapsed ? label : undefined}
        aria-current={active ? "page" : undefined}
        onClick={() => setMobileOpen(false)}
        className={className}
      >
        {content}
      </Link>
    ) : (
      <span title={collapsed ? `${label} — ${t("nav.soon")}` : label} aria-disabled="true" className={className}>
        {content}
      </span>
    );
  }

  const nav = (
    <>
      <div className="relative p-2">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={menuQuery}
          onChange={(event) => setMenuQuery(event.target.value)}
          placeholder={t("nav.searchMenu")}
          aria-label={t("nav.searchMenu")}
          className={cn(
            "min-h-9 w-full rounded-[10px] border border-border bg-background ps-8 pe-2 font-sans text-xs placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
            collapsed && "hidden",
          )}
        />
      </div>
      <nav className="flex-1 overflow-y-auto px-2 pb-3" aria-label={t("title")}>
        {navItems().map((group) => (
          <div key={group.key} className="mb-3">
            {!collapsed ? (
              <p className="px-2.5 pb-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t(`groups.${group.key}` as never)}
              </p>
            ) : null}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.href}>{renderNavItem(item)}</li>
              ))}
            </ul>
          </div>
        ))}
        {navItems().length === 0 ? (
          <p className="px-2.5 py-4 font-sans text-xs text-muted-foreground">{t("searchDialog.empty")}</p>
        ) : null}
      </nav>
    </>
  );

  const sidebarFooter = (
    <div className="border-t border-border p-2.5">
      {!collapsed ? (
        <div className="rounded-[var(--radius-card)] border border-border bg-muted/40 p-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary font-display text-sm font-semibold text-primary-foreground">
              K
            </span>
            <div className="min-w-0">
              <p className="truncate font-sans text-xs font-semibold">{t("workspace.name")}</p>
              <p className="truncate font-sans text-[10px] text-muted-foreground">{t("workspace.office")}</p>
            </div>
          </div>
          <Link
            href="/"
            className="mt-2 inline-flex min-h-8 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-card font-sans text-[11px] font-semibold hover:bg-muted"
          >
            <ExternalLink className="size-3" aria-hidden="true" />
            {t("nav.viewSite")}
          </Link>
        </div>
      ) : (
        <Link
          href="/"
          title={t("nav.viewSite")}
          className="flex min-h-9 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </Link>
      )}
      <div className={cn("mt-1.5 flex", collapsed ? "flex-col" : "items-center gap-1")}>
        <Link
          href="/help"
          className={cn(
            "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[10px] px-2 font-sans text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
            collapsed ? "w-full" : "flex-1",
          )}
        >
          <BookOpen className="size-3.5" aria-hidden="true" />
          {!collapsed ? t("nav.help") : null}
        </Link>
        <button
          type="button"
          disabled
          title={t("nav.soon")}
          className={cn(
            "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[10px] px-2 font-sans text-[11px] font-medium text-muted-foreground/60",
            collapsed ? "w-full" : "flex-1",
          )}
        >
          <Sparkles className="size-3.5" aria-hidden="true" />
          {!collapsed ? t("nav.whatsNew") : null}
        </button>
      </div>
      <div
        className={cn(
          "mt-1.5 flex items-center gap-2 border-t border-border pt-2",
          collapsed && "justify-center",
        )}
      >
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft font-sans text-[11px] font-semibold text-primary">
          {displayName
            .split(" ")
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </span>
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate font-sans text-xs font-semibold">{displayName}</p>
            <p className="truncate font-sans text-[10px] text-muted-foreground">{t("status.role.admin")}</p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => toggleCollapsed()}
          aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          aria-label={t("nav.signOut")}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
        >
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-e border-border bg-card transition-[width] duration-200 lg:flex",
          sidebarWidth,
        )}
        aria-label={t("title")}
      >
        <div className={cn("flex h-16 shrink-0 items-center border-b border-border px-3", collapsed && "justify-center px-2")}>
          <details className="relative w-full">
            <summary
              className={cn(
                "flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-[10px] px-1.5 py-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)] [&::-webkit-details-marker]:hidden",
                collapsed && "justify-center",
              )}
            >
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-sm font-semibold text-primary-foreground">
                K
              </span>
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-sans text-xs font-semibold">{t("workspace.name")}</span>
                    <span className="block truncate font-sans text-[10px] text-muted-foreground">
                      {t("workspace.office")}
                    </span>
                  </span>
                  <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </>
              ) : null}
            </summary>
            <div className="absolute start-0 top-12 z-40 w-64 rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-lg">
              <p className="px-2 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("workspace.label")}
              </p>
              <div className="flex items-center gap-2 rounded-lg bg-primary-soft/60 px-2 py-2">
                <Check className="size-3.5 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1 font-sans text-xs font-semibold">
                  {t("workspace.name")} — {t("workspace.office")}
                </span>
              </div>
              <span className="mt-1 block cursor-default rounded-lg px-2 py-2 font-sans text-xs text-muted-foreground/60">
                {t("workspace.other")}
              </span>
            </div>
          </details>
        </div>
        {nav}
        {sidebarFooter}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
          <div className="flex h-16 items-center gap-1.5 px-3 sm:gap-2 sm:px-5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t("nav.openMenu")}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>

            <nav aria-label={t("title")} className="hidden min-w-0 items-center gap-1 font-sans text-xs md:flex">
              <Link href="/admin" className="truncate text-muted-foreground hover:text-foreground">
                {t("title")}
              </Link>
              {breadcrumbs.map((crumb) => (
                <React.Fragment key={crumb.href}>
                  <ChevronDown className="size-3 -rotate-90 text-muted-foreground/60 rtl:rotate-90" aria-hidden="true" />
                  {crumb.last ? (
                    <span className="truncate font-semibold">{crumb.label}</span>
                  ) : (
                    <span className="truncate text-muted-foreground">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>

            <div className="ms-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-background px-2.5 font-sans text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] sm:min-w-56"
              >
                <Search className="size-3.5" aria-hidden="true" />
                <span className="sr-only flex-1 text-start sm:not-sr-only">{t("topbar.search")}</span>
                <kbd aria-hidden="true" className="hidden items-center gap-0.5 rounded border border-border px-1 py-0.5 font-mono text-[10px] sm:inline-flex">
                  <Command className="size-2.5" aria-hidden="true" />K
                </kbd>
              </button>

              {/* Quick create */}
              <details className="relative hidden sm:block">
                <summary
                  aria-label={t("topbar.quickCreate")}
                  className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-full bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)] [&::-webkit-details-marker]:hidden"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">{t("topbar.quickCreate")}</span>
                </summary>
                <div className="absolute end-0 top-11 z-40 w-56 rounded-[var(--radius-card)] border border-border bg-card p-1.5 shadow-lg">
                  {QUICK_CREATE.map((item) => {
                    const Icon = item.icon;
                    const content = (
                      <>
                        <Icon className="size-3.5" aria-hidden="true" />
                        <span className="flex-1 text-start">{t(`quickCreate.${item.key}` as never)}</span>
                        {!item.href ? (
                          <span className="rounded-full bg-muted px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase text-muted-foreground">
                            {t("nav.soon")}
                          </span>
                        ) : null}
                      </>
                    );
                    return item.href ? (
                      <Link
                        key={item.key}
                        href={item.href}
                        className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 font-sans text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        key={item.key}
                        type="button"
                        disabled
                        title={t("common.soon")}
                        className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 font-sans text-sm text-muted-foreground"
                      >
                        {content}
                      </button>
                    );
                  })}
                </div>
              </details>

              {/* Date range context */}
              <label className="hidden items-center gap-1 rounded-full border border-border px-2 lg:inline-flex">
                <CalendarDays className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <select
                  value={range}
                  onChange={(event) => setRange(event.target.value as typeof range)}
                  aria-label={t("topbar.dateRange")}
                  className="min-h-8 bg-transparent font-sans text-xs font-medium focus-visible:outline-none"
                >
                  <option value="7d">{t("range.7d")}</option>
                  <option value="30d">{t("range.30d")}</option>
                  <option value="90d">{t("range.90d")}</option>
                </select>
              </label>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleNotifications}
                  aria-label={t("topbar.notifications")}
                  aria-expanded={notificationsOpen}
                  className="relative inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {pendingRefunds > 0 ? (
                    <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-highlight" aria-hidden="true" />
                  ) : null}
                </button>
                {notificationsOpen ? (
                  <div className="absolute end-0 top-11 z-40 w-80 rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-xl">
                    <div className="flex items-center justify-between border-b border-border px-2 pb-2">
                      <p className="font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("topbar.notifications")}
                      </p>
                      <span className="rounded-full bg-muted px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase text-muted-foreground">
                        {t("topbar.all")}
                      </span>
                    </div>
                    {actions === null ? (
                      <p className="px-2 py-4 font-sans text-xs text-muted-foreground">{t("loading")}</p>
                    ) : actions.every((item) => item.count === 0) ? (
                      <p className="px-2 py-4 font-sans text-xs text-muted-foreground">{t("topbar.none")}</p>
                    ) : (
                      <ul className="flex flex-col py-1">
                        {actions
                          .filter((item) => item.count > 0)
                          .map((item) => (
                            <li
                              key={item.key}
                              className="flex items-start gap-2 rounded-lg px-2 py-2 font-sans text-xs"
                            >
                              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-highlight" aria-hidden="true" />
                              <span className="min-w-0 flex-1">
                                <span className="block font-medium">
                                  {t(`dashboard.actions.${item.key}` as never)}
                                </span>
                                <span className="block text-[10px] text-muted-foreground">
                                  {t("dashboard.actions.count", { count: item.count })}
                                </span>
                              </span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>

              <ThemeToggle className="border-0 bg-transparent" />
              <button
                type="button"
                onClick={switchLocale}
                aria-label={`${locale === "fa" ? "EN" : "فا"} · ${t("topbar.language")}`}
                className="hidden min-h-9 items-center gap-1 rounded-full border border-border px-2.5 font-sans text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)] sm:inline-flex"
              >
                <Globe className="size-3.5" aria-hidden="true" />
                {locale === "fa" ? "EN" : "فا"}
              </button>

              <details className="relative">
                <summary
                  aria-label={`${displayName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()} · ${t("topbar.menu")}`}
                  className="flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-full border border-border py-0.5 pe-1.5 ps-0.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)] [&::-webkit-details-marker]:hidden"
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft font-sans text-[11px] font-semibold text-primary">
                    {displayName
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <ChevronDown className="size-3 text-muted-foreground" aria-hidden="true" />
                </summary>
                <div className="absolute end-0 top-11 z-40 w-60 rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-xl">
                  <div className="border-b border-border px-2 pb-2">
                    <p className="font-sans text-[10px] text-muted-foreground">{t("topbar.signedInAs")}</p>
                    <p className="truncate font-sans text-sm font-semibold">{displayName}</p>
                    <p className="truncate font-sans text-[11px] text-muted-foreground">{session.email}</p>
                  </div>
                  <div className="flex flex-col py-1">
                    <span className="flex min-h-9 cursor-default items-center gap-2 rounded-lg px-2 font-sans text-sm text-muted-foreground">
                      <Users className="size-4" aria-hidden="true" />
                      <span className="flex-1">{t("topbar.profile")}</span>
                      <span className="rounded-full bg-muted px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase">
                        {t("nav.soon")}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShortcutsOpen(true)}
                      className="flex min-h-9 items-center gap-2 rounded-lg px-2 font-sans text-sm hover:bg-muted"
                    >
                      <Keyboard className="size-4" aria-hidden="true" />
                      {t("topbar.shortcuts")}
                    </button>
                    <Link href="/" className="flex min-h-9 items-center gap-2 rounded-lg px-2 font-sans text-sm hover:bg-muted">
                      <ExternalLink className="size-4" aria-hidden="true" />
                      {t("nav.viewSite")}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 font-sans text-sm text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    {t("nav.signOut")}
                  </button>
                </div>
              </details>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-3 pb-10 pt-5 sm:px-5">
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
              <span className="font-display text-lg">{t("title")}</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t("nav.closeMenu")}
                className="inline-flex size-9 items-center justify-center rounded-full hover:bg-muted"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            {nav}
            {sidebarFooter}
          </div>
        </div>
      ) : null}

      {/* Global search dialog */}
      {searchOpen ? (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 p-4 pt-[10vh]">
          <button
            type="button"
            aria-label={t("nav.closeMenu")}
            onClick={() => setSearchOpen(false)}
            className="absolute inset-0"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("searchDialog.title")}
            className="relative w-full max-w-xl overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-border px-4">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchDialog.placeholder")}
                aria-label={t("searchDialog.title")}
                className="min-h-12 flex-1 bg-transparent font-sans text-sm focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
              >
                Esc
              </button>
            </div>
            <div className="flex flex-wrap gap-1 border-b border-border px-3 py-2">
              {SEARCH_SCOPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScope(item.id)}
                  aria-pressed={scope === item.id}
                  className={cn(
                    "min-h-7 rounded-full px-2.5 font-sans text-[11px] font-medium",
                    scope === item.id ? "bg-primary-soft text-primary" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {t(`searchDialog.${item.key}` as never)}
                </button>
              ))}
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {query.trim().length < 2 ? (
                <p className="px-2 py-6 text-center font-sans text-xs text-muted-foreground">
                  {t("searchDialog.hint")}
                </p>
              ) : searching ? (
                <p className="px-2 py-6 text-center font-sans text-xs text-muted-foreground">{t("loading")}</p>
              ) : results.length === 0 ? (
                <p className="px-2 py-6 text-center font-sans text-xs text-muted-foreground">
                  {t("searchDialog.empty")}
                </p>
              ) : (
                <ul className="flex flex-col gap-0.5">
                  {results.map((result) => {
                    const ready = isReadyHref(result.href);
                    const row = (
                      <>
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft font-sans text-[9px] font-bold uppercase text-primary">
                          {t(`searchDialog.${result.type}` as never).slice(0, 2)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-sans text-sm font-medium">{result.label}</span>
                          <span className="block truncate font-sans text-[11px] text-muted-foreground">
                            {result.sublabel}
                          </span>
                        </span>
                        {!ready ? (
                          <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 font-sans text-[9px] font-semibold text-muted-foreground">
                            {t("searchDialog.moduleSoon")}
                          </span>
                        ) : null}
                      </>
                    );
                    return (
                      <li key={`${result.type}-${result.id}`}>
                        {ready ? (
                          <Link
                            href={result.href}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                          >
                            {row}
                          </Link>
                        ) : (
                          <span className="flex items-center gap-2.5 rounded-lg px-2.5 py-2">
                            {row}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Shortcuts dialog */}
      {shortcutsOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <button
            type="button"
            aria-label={t("shortcuts.close")}
            onClick={() => setShortcutsOpen(false)}
            className="absolute inset-0"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("shortcuts.title")}
            className="relative w-full max-w-md rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl">{t("shortcuts.title")}</h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label={t("shortcuts.close")}
                className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="flex flex-col gap-2 font-sans text-sm">
              {[
                { keys: ["⌘", "K"], label: t("shortcuts.search") },
                { keys: ["?"], label: t("shortcuts.help") },
                { keys: ["G", "D"], label: t("shortcuts.goDashboard") },
                { keys: ["G", "B"], label: t("shortcuts.goBookings") },
              ].map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-3">
                  <span>{row.label}</span>
                  <span className="flex gap-1">
                    {row.keys.map((key) => (
                      <kbd
                        key={key}
                        className="min-w-6 rounded border border-border bg-muted px-1.5 py-0.5 text-center font-mono text-[11px]"
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 font-sans text-[11px] leading-relaxed text-muted-foreground">
              {t("shortcuts.note")}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
