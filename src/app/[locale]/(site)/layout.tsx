import type { ReactNode } from "react";
import { SiteShell } from "@/components/site/site-shell";

/**
 * Layout for the public site group (brief §4): announcement bar + header + page
 * + rich footer, with the global overlays mounted once. Deliberately does
 * **not** read params, headers, translations or the current time — under
 * Cache Components any of those here would block prerendering for every page
 * in the group (L-020). Child pages call `setRequestLocale` themselves; the
 * copyright year and the announcement countdown are read on the client.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteShell>{children}</SiteShell>
    </div>
  );
}
