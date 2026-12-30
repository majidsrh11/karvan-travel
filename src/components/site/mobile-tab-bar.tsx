"use client";

import { Heart, User, Compass, MessageSquare, Sparkles } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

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
