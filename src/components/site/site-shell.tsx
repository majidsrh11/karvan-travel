"use client";

import * as React from "react";
import { SiteHeader } from "@/components/site/site-header";
import { AnnouncementBar } from "@/components/site/announcement-bar";
import { SiteFooter } from "@/components/site/site-footer";
import dynamic from "next/dynamic";
import { MobileTabBar } from "@/components/site/mobile-tab-bar";
import { Concierge } from "@/components/site/concierge";
import { CookieConsent } from "@/components/site/cookie-consent";
import { BackToTop } from "@/components/site/back-to-top";
import { RouteProgress, OfflineBanner } from "@/components/site/route-progress";
import { DemoNavigator } from "@/components/site/demo-navigator";
import { PaletteHotkey } from "@/components/site/palette-hotkey";
import { useDemoStore } from "@/stores/demo-store";
import { useOverlayStore } from "@/stores/overlay-store";

// Overlays that only matter after a click load on first open (D-038).
const CommandPalette = dynamic(
  () => import("@/components/site/command-palette").then((module) => module.CommandPalette),
  { ssr: false },
);
const MobileMenu = dynamic(
  () => import("@/components/site/mobile-menu").then((module) => module.MobileMenu),
  { ssr: false },
);

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

/**
 * The public site shell (brief §4): one header, the page, the rich footer, and
 * the global overlays. Mounted only by the `(site)` group, so the account and
 * admin areas never inherit a marketing header or footer.
 */
export function SiteShell({
  children,
  overlay = false,
}: {
  children: React.ReactNode;
  overlay?: boolean;
}) {
  const role = useDemoStore((state) => state.role);
  const paletteOpen = useOverlayStore((state) => state.paletteOpen);
  const mobileMenuOpen = useOverlayStore((state) => state.mobileMenuOpen);

  return (
    <>
      <RouteProgress />
      <AnnouncementBar />
      <SiteHeader overlay={overlay} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />

      <PaletteHotkey />
      {mobileMenuOpen ? <MobileMenu /> : null}
      <MobileTabBar signedIn={role !== "guest"} />
      {paletteOpen ? <CommandPalette /> : null}
      <Concierge />
      <BackToTop />
      <CookieConsent />
      <OfflineBanner />
      {DEMO_MODE ? <DemoNavigator /> : null}
    </>
  );
}
