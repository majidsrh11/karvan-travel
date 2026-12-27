"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { CalendarDays, Columns3, List } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

/** List / calendar / board switcher shared by the three bookings routes. */
export function BookingsNav() {
  const t = useTranslations("admin.bookings");
  const pathname = usePathname();
  const links = [
    { href: "/admin/bookings", key: "list", icon: List, exact: true },
    { href: "/admin/bookings/calendar", key: "calendar", icon: CalendarDays, exact: false },
    { href: "/admin/bookings/board", key: "board", icon: Columns3, exact: false },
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

export function money(cents: number, locale: string): string {
  return formatPrice(cents, { locale, currency: "USD" });
}

/** YYYY-MM-DD arithmetic that never reads the clock (L-021). */
export function parseISO(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDaysISO(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toISO(date);
}

/** Monday of the week the date falls in. */
export function startOfWeekISO(iso: string): string {
  const date = parseISO(iso);
  const offset = (date.getUTCDay() + 6) % 7;
  return addDaysISO(iso, -offset);
}

export function shiftMonthISO(iso: string, months: number): string {
  const date = parseISO(iso);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  return toISO(date);
}

export function monthCells(anchorISO: string): string[] {
  const first = parseISO(shiftMonthISO(anchorISO, 0));
  const start = startOfWeekISO(toISO(first));
  return Array.from({ length: 42 }, (_, index) => addDaysISO(start, index));
}

