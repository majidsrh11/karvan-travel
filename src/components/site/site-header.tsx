"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { DesktopNav } from "./mega-menu";
import { HeaderUtilities } from "./header-utilities";
import { useScrollState } from "./use-scroll-state";
import { useOverlayStore } from "@/stores/overlay-store";
import { cn } from "@/lib/cn";

export interface SiteHeaderProps {
  /**
   * Renders transparent over a hero and morphs on scroll (the home page).
   * Off for interior pages, which need an opaque bar from the start.
   */
  overlay?: boolean;
}

/**
 * Single-row site header (brief §7.1) — replaces the reference's two stacked
 * bars. 72px tall, 64px once scrolled; transparent liquid glass over a hero,
 * solid blurred bar afterwards; hides on scroll-down and returns on scroll-up.
 * Measured with a scroll listener batched into rAF, so it stays cheap.
 */
export function SiteHeader({ overlay = false }: SiteHeaderProps) {
  const t = useTranslations("header");
  const pathname = usePathname();
  const { scrolled, hidden } = useScrollState();
  const setMobileMenuOpen = useOverlayStore((state) => state.setMobileMenuOpen);
  const setPaletteOpen = useOverlayStore((state) => state.setPaletteOpen);

  const isHome = pathname === "/";
  const transparent = overlay && isHome && !scrolled;

  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:inset-inline-start-4 focus:top-4 focus:z-[60]"
      >
        {t("skipToContent")}
      </a>

      <header
        data-transparent={transparent || undefined}
        className={cn(
          "sticky top-0 z-40 w-full transition-[transform,background-color,box-shadow,height] duration-[var(--duration-2)] ease-[var(--ease-karvan)]",
          scrolled ? "h-16" : "h-[72px]",
          transparent
            ? "bg-transparent text-white"
            : "border-b border-border bg-background/80 shadow-sm backdrop-blur-xl",
          hidden ? "-translate-y-full" : "translate-y-0",
        )}
      >
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="shrink-0" aria-label="Karvan">
            <Logo variant={transparent ? "inverted" : "full"} size={32} />
          </Link>

          <DesktopNav className="mx-auto" />

          <div className="ms-auto flex items-center gap-1.5 lg:ms-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className={cn(
                "hidden h-9 items-center gap-2 rounded-full border px-3 font-sans text-sm md:inline-flex",
                "transition-colors duration-[var(--duration-1)]",
                transparent
                  ? "border-white/30 text-white hover:bg-white/10"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
              )}
              aria-label={t("openSearch")}
            >
              <SearchIcon />
              <span className="hidden lg:inline">{t("openSearch")}</span>
              <kbd className="hidden rounded border border-current/25 px-1 text-[10px] lg:inline">
                ⌘K
              </kbd>
            </button>

            <HeaderUtilities compact={transparent} />

            <Link
              href="/plan-a-trip"
              className={cn(
                "hidden h-9 items-center rounded-[var(--radius-control)] px-4 font-sans text-sm font-semibold sm:inline-flex",
                transparent
                  ? "border border-white/40 text-white hover:bg-white/10"
                  : "bg-primary text-primary-foreground hover:brightness-110",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
              )}
            >
              {t("planTrip")}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t("openMenu")}
              className={cn(
                "inline-flex size-10 items-center justify-center rounded-full border lg:hidden",
                transparent ? "border-white/30 text-white" : "border-border bg-card text-foreground",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
              )}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <circle cx="6.5" cy="6.5" r="4.75" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10.2 10.2 13 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden="true">
      <path d="M1 1h16M1 7h16M1 13h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
