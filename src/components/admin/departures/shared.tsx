"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { CalendarDays, List } from "lucide-react";
import { cn } from "@/lib/cn";
import type { AdminDepartureRow } from "@/lib/schemas/admin";

/** List / calendar switcher shared by the two departures routes. */
export function DeparturesNav() {
  const t = useTranslations("admin.departures");
  const pathname = usePathname();
  const links = [
    { href: "/admin/departures", key: "list", icon: List, exact: true },
    { href: "/admin/departures/calendar", key: "calendar", icon: CalendarDays, exact: false },
  ] as const;

  return (
    <div
      role="group"
      aria-label={t("nav.label")}
      className="inline-flex rounded-full border border-border bg-card p-1"
    >
      {links.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-sans text-xs font-semibold",
              active ? "bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {t(`nav.${item.key}`)}
          </Link>
        );
      })}
    </div>
  );
}

export { money, parseISO, addDaysISO, startOfWeekISO, shiftMonthISO, monthCells } from "../bookings/shared";

/** Tailwind classes for the seat bar, from open seats to sold out. */
export function capacityTone(row: AdminDepartureRow): string {
  if (row.remaining === 0) return "bg-destructive";
  if (row.remaining <= 3) return "bg-warning";
  return "bg-primary";
}

export function CapacityBar({
  row,
  className,
}: {
  row: AdminDepartureRow;
  className?: string;
}) {
  const percent = Math.min(100, Math.max(0, row.fillPercent));
  return (
    <span
      className={cn("block h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
      role="img"
      aria-label={`${row.sold}/${row.capacity}`}
    >
      <span
        className={cn("block h-full rounded-full", capacityTone(row))}
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}

/** Days from one ISO date to another; never reads the clock (L-021). */
export function daysBetweenISO(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const start = Date.UTC(fy!, (fm ?? 1) - 1, fd ?? 1);
  const end = Date.UTC(ty!, (tm ?? 1) - 1, td ?? 1);
  return Math.round((end - start) / 86_400_000);
}

export const subscribeNoop = () => () => {};
export const getClientSnapshot = () => true;
export const getServerSnapshot = () => false;
