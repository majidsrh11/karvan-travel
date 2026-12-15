"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { X, ChevronDown, Heart, User, Compass, MessageSquare, Sparkles } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { PRIMARY_NAV } from "./nav-config";
import { useOverlayStore } from "@/stores/overlay-store";
import { LocaleSwitcher } from "@/components/theme/locale-switcher";
import { cn } from "@/lib/cn";

/**
 * Full-height mobile menu (brief §7.1): large-type nav with accordion
 * submenus, quick links, language switch and a contact card. It is a
 * non-modal sheet that traps nothing — Escape closes it and focus returns to
 * the trigger, and the body scroll is locked while it is open.
 */
export function MobileMenu() {
  const t = useTranslations("nav");
  const th = useTranslations("header");
  const open = useOverlayStore((state) => state.mobileMenuOpen);
  const setOpen = useOverlayStore((state) => state.setMobileMenuOpen);
  const pathname = usePathname();
  const panel = React.useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = React.useState<string | null>(null);

  // Close on route change so a link tap never leaves the sheet open.
  React.useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  React.useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    panel.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label={th("closeMenu")}
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-[color:color-mix(in_oklch,var(--foreground)_45%,transparent)] backdrop-blur-sm"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={th("openMenu")}
        tabIndex={-1}
        className="absolute inset-y-0 end-0 flex w-[min(420px,92vw)] flex-col bg-background shadow-xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="font-display text-lg">Karvan</p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={th("closeMenu")}
            className="inline-flex size-10 items-center justify-center rounded-full border border-border text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label={th("openMenu")} className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="flex flex-col">
            {PRIMARY_NAV.map((item) => {
              const label = t(`items.${item.labelKey}` as never);
              const group = item.menu?.[0];
              if (!group) {
                return (
                  <li key={item.labelKey}>
                    <Link
                      href={item.href ?? "/"}
                      className="flex min-h-12 items-center rounded-xl px-3 font-display text-2xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                    >
                      {label}
                    </Link>
                  </li>
                );
              }
              const isExpanded = expanded === item.labelKey;
              return (
                <li key={item.labelKey}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpanded(isExpanded ? null : item.labelKey)}
                    className="flex min-h-12 w-full items-center justify-between rounded-xl px-3 font-display text-2xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    {label}
                    <ChevronDown
                      className={cn("size-5 text-muted-foreground transition-transform", isExpanded && "rotate-180")}
                      aria-hidden="true"
                    />
                  </button>
                  {isExpanded ? (
                    <div className="mb-2 mt-1 flex flex-col gap-3 rounded-xl bg-muted/50 px-3 py-3">
                      {group.columns.map((column) => (
                        <div key={column.titleKey}>
                          <p className="text-overline text-muted-foreground">
                            {t(column.titleKey as never)}
                          </p>
                          <ul className="mt-1 flex flex-col">
                            {column.items.map((child) => (
                              <li key={child.labelKey}>
                                <Link
                                  href={child.href}
                                  className="flex min-h-9 items-center rounded-lg px-1 font-sans text-sm hover:underline"
                                >
                                  {t(child.labelKey as never)}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {group.footerKey && group.footerHref ? (
                        <Link
                          href={group.footerHref}
                          className="font-sans text-sm font-semibold text-primary hover:underline"
                        >
                          {t(group.footerKey as never)}
                        </Link>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border px-5 py-4">
          <LocaleSwitcher />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] border border-border font-sans text-sm font-semibold"
            >
              {th("signIn")}
            </Link>
            <Link
              href="/plan-a-trip"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-primary font-sans text-sm font-semibold text-primary-foreground"
            >
              {th("planTrip")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Bottom tab bar for signed-in travelers on mobile (brief §7.1). Hidden on
 * desktop; the account shell in Phase 6 will reuse it.
 */
export function MobileTabBar({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  if (!signedIn) return null;

  const tabs = [
    { href: "/", label: "Explore", icon: Compass },
    { href: "/account/trips", label: "Trips", icon: User },
    { href: "/account/wishlist", label: "Wishlist", icon: Heart },
    { href: "/account/messages", label: "Messages", icon: MessageSquare },
    { href: "/account", label: "Account", icon: Sparkles },
  ];

  return (
    <nav
      aria-label="Account"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 font-sans text-[11px]",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
