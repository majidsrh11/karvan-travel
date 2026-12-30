"use client";

import * as React from "react";
import { SiteHeader } from "@/components/site/site-header";
import { AnnouncementBar } from "@/components/site/announcement-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { MobileMenu, MobileTabBar } from "@/components/site/mobile-menu";
import { CommandPalette } from "@/components/site/command-palette";
import { Concierge } from "@/components/site/concierge";
import { CookieConsent } from "@/components/site/cookie-consent";
import { BackToTop } from "@/components/site/back-to-top";
import { RouteProgress, OfflineBanner } from "@/components/site/route-progress";
import { ToastProvider } from "@/components/site/toast-provider";
import { DemoNavigator } from "@/components/site/demo-navigator";
import { useDemoStore } from "@/stores/demo-store";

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

  return (
    <>
      <RouteProgress />
      <AnnouncementBar />
      <SiteHeader overlay={overlay} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />

      <MobileMenu />
      <MobileTabBar signedIn={role !== "guest"} />
      <CommandPalette />
      <Concierge />
      <BackToTop />
      <CookieConsent />
      <OfflineBanner />
      <ToastProvider />
      {DEMO_MODE ? <DemoNavigator /> : null}
    </>
  );
}
