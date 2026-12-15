"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Settings2, X, RotateCcw } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useOverlayStore } from "@/stores/overlay-store";
import { useDemoStore, type DemoTradingRole } from "@/stores/demo-store";
import { useThemePreset } from "@/components/theme/preset-provider";
import { THEME_PRESETS } from "@/config/themes";
import { routes, hrefFor, type RouteGroup } from "@/config/routes";
import { setErrorRate, getErrorRate, subscribeErrorRate } from "@/lib/api/mock-network";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/cn";

const GROUP_ORDER: RouteGroup[] = ["site", "booking", "auth", "account", "admin", "system"];

/**
 * Demo Navigator (brief §4). Gated by NEXT_PUBLIC_DEMO_MODE and mounted only in
 * that mode, so the real header stays a clean travel IA instead of leaking
 * template internals. Lists every route from the registry, plus the role
 * switcher, theme preset, error-rate toggle and "reset demo data".
 */
export function DemoNavigator() {
  const t = useTranslations("demo");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const open = useOverlayStore((state) => state.demoOpen);
  const setOpen = useOverlayStore((state) => state.setDemoOpen);
  const role = useDemoStore((state) => state.role);
  const setRole = useDemoStore((state) => state.setRole);
  const { preset, setPreset } = useThemePreset();
  const [resetDone, setResetDone] = React.useState(false);
  // Read through useSyncExternalStore: no setState in an effect, and the slider
  // stays in sync when the value changes from anywhere else.
  const errorRate = React.useSyncExternalStore(
    subscribeErrorRate,
    getErrorRate,
    () => 0,
  );

  const grouped = React.useMemo(() => {
    const map = new Map<RouteGroup, typeof routes>();
    for (const group of GROUP_ORDER) {
      map.set(
        group,
        routes.filter((route) => route.group === group && route.demo !== false),
      );
    }
    return map;
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "fixed bottom-5 start-5 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2",
          "font-sans text-xs font-semibold text-foreground shadow-lg",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        )}
        aria-expanded={open}
        aria-label={t("title")}
      >
        <Settings2 className="size-3.5" aria-hidden="true" />
        {t("open")}
      </button>

      {open ? (
        <aside
          role="dialog"
          aria-label={t("title")}
          className="fixed inset-y-0 start-0 z-50 flex w-[min(380px,94vw)] flex-col border-e border-border bg-background shadow-xl"
        >
          <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <p className="font-display text-lg">{t("title")}</p>
              <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {/* Role */}
            <section className="mb-5">
              <p className="text-overline text-muted-foreground">{t("role")}</p>
              <div className="mt-2 flex gap-1.5">
                {(["guest", "traveler", "admin"] as DemoTradingRole[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={role === value}
                    onClick={() => setRole(value)}
                    className={cn(
                      "flex-1 rounded-full border px-2 py-1 font-sans text-xs",
                      role === value
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border text-muted-foreground hover:border-foreground/30",
                    )}
                  >
                    {t(`roles.${value}` as never)}
                  </button>
                ))}
              </div>
            </section>

            {/* Preset */}
            <section className="mb-5">
              <p className="text-overline text-muted-foreground">{t("preset")}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {THEME_PRESETS.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    aria-pressed={preset === item.slug}
                    onClick={() => setPreset(item.slug)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-sans text-xs",
                      preset === item.slug
                        ? "border-primary text-foreground"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    <span className="flex overflow-hidden rounded-full border border-border">
                      {item.swatch.map((colour) => (
                        <span
                          key={colour}
                          className="size-3"
                          style={{ backgroundColor: colour }}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    {item.slug}
                  </button>
                ))}
              </div>
            </section>

            {/* Error rate */}
            <section className="mb-5">
              <label htmlFor="demo-error-rate" className="text-overline text-muted-foreground">
                {t("errorRate")} · {Math.round(errorRate * 100)}%
              </label>
              <input
                id="demo-error-rate"
                type="range"
                min={0}
                max={100}
                step={10}
                value={Math.round(errorRate * 100)}
                onChange={(event) => {
                  const value = Number(event.target.value) / 100;
                  setErrorRate(value);
                }}
                className="mt-2 w-full accent-[var(--primary)]"
              />
            </section>

            {/* Routes */}
            {GROUP_ORDER.map((group) => {
              const items = grouped.get(group) ?? [];
              if (items.length === 0) return null;
              return (
                <section key={group} className="mb-4">
                  <p className="text-overline text-muted-foreground">
                    {t(`groups.${group}` as never)}
                  </p>
                  <ul className="mt-1 flex flex-col">
                    {items.map((route) => {
                      const href = hrefFor(route);
                      const active =
                        pathname === href ||
                        (href !== "/" && pathname.startsWith(href));
                      return (
                        <li key={route.path}>
                          <button
                            type="button"
                            onClick={() => router.push(href)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-2 py-1 text-start font-sans text-xs",
                              active
                                ? "bg-primary-soft text-primary"
                                : "text-foreground hover:bg-muted",
                            )}
                          >
                            <span className="truncate">{route.labelKey}</span>
                            <code className="shrink-0 font-mono text-[10px] text-muted-foreground">
                              {route.path}
                            </code>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}

            <p className="text-[11px] text-muted-foreground">
              {tn("destinations")} · {locale}
            </p>
          </div>

          <div className="border-t border-border p-3">
            <button
              type="button"
              onClick={async () => {
                await api.resetDemoData();
                setResetDone(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border px-3 py-2 font-sans text-sm font-semibold hover:bg-muted"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {resetDone ? t("resetDone") : t("reset")}
            </button>
          </div>
        </aside>
      ) : null}
    </>
  );
}
