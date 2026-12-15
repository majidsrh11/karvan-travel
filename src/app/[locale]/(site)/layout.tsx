import type { ReactNode } from "react";
import { SiteShell } from "@/components/site/site-shell";

/**
 * Layout for the public site group (brief §4): header + page + rich footer, with
 * the global overlays mounted once. Deliberately does **not** read params,
 * headers, translations or the current time — under Cache Components any of
 * those here would block prerendering for every page in the group. Child pages
 * call `setRequestLocale` themselves, and the copyright year is read on the
 * client by `<CopyrightYear>`.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteShell>{children}</SiteShell>
    </div>
  );
}
