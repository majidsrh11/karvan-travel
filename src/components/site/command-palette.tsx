"use client";

import * as React from "react";
import { Command } from "cmdk";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  Moon,
  Languages,
  Trash2,
  Sparkles,
  MapPin,
  Compass,
  FileText,
  CircleHelp,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useOverlayStore } from "@/stores/overlay-store";
import { useRecentlyViewedStore } from "@/stores/recently-viewed-store";
import { useCurrencyStore } from "@/stores/currency-store";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/cn";

interface HelpItem {
  slug: string;
  category: string;
  title: { en: string; fa: string };
}

interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  group: "destinations" | "tours" | "pages";
  onSelect: () => void;
}

const PAGES = [
  { labelKey: "pages.home", href: "/" },
  { labelKey: "pages.tours", href: "/tours" },
  { labelKey: "pages.destinations", href: "/destinations" },
  { labelKey: "pages.deals", href: "/deals" },
  { labelKey: "pages.journal", href: "/journal" },
  { labelKey: "pages.about", href: "/about" },
  { labelKey: "pages.contact", href: "/contact" },
  { labelKey: "pages.help", href: "/help" },
  { labelKey: "pages.planATrip", href: "/plan-a-trip" },
  { labelKey: "pages.trackBooking", href: "/track-booking" },
  { labelKey: "pages.giftCards", href: "/gift-cards" },
  { labelKey: "pages.designSystem", href: "/design-system" },
] as const;

/**
 * Command palette (brief §7.3). Opens with ⌘K / Ctrl K anywhere, or `/` when
 * focus is not in a field. Searches the seeded catalog through the service
 * layer, so it shows real prices and real destinations.
 */
export function CommandPalette() {
  const t = useTranslations("commandPalette");
  const th = useTranslations("header");
  const locale = useLocale();
  const router = useRouter();
  const open = useOverlayStore((state) => state.paletteOpen);
  const setOpen = useOverlayStore((state) => state.setPaletteOpen);
  const setConciergeOpen = useOverlayStore((state) => state.setConciergeOpen);
  const recent = useRecentlyViewedStore((state) => state.items);
  const clearRecent = useRecentlyViewedStore((state) => state.clear);
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const { setTheme, resolvedTheme } = useTheme();

  const [query, setQuery] = React.useState("");
  const [destinations, setDestinations] = React.useState<PaletteItem[]>([]);
  const [tours, setTours] = React.useState<PaletteItem[]>([]);
  const [helpArticles, setHelpArticles] = React.useState<HelpItem[]>([]);

  // Global hotkeys.
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const inField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!open);
        return;
      }
      if (event.key === "/" && !inField && !open) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  // Load the catalog once the palette is first opened.
  React.useEffect(() => {
    if (!open || destinations.length > 0) return;
    let cancelled = false;
    void (async () => {
      const [destinationList, tourPage, helpList] = await Promise.all([
        api.destinations.list(),
        api.tours.list({ pageSize: 40, sort: "recommended" }),
        api.help.list(),
      ]);
      if (cancelled) return;
      setHelpArticles(
        helpList.map((article) => ({
          slug: article.slug,
          category: article.category,
          title: { en: article.title.en, fa: article.title.fa },
        })),
      );
      setDestinations(
        destinationList.map((destination) => ({
          id: destination.id,
          label: locale === "fa" ? destination.name.fa : destination.name.en,
          hint: locale === "fa" ? destination.country.fa : destination.country.en,
          group: "destinations",
          onSelect: () => router.push(`/destinations/${destination.slug}`),
        })),
      );
      setTours(
        tourPage.items.map((tour) => ({
          id: tour.id,
          label: locale === "fa" ? tour.title.fa : tour.title.en,
          hint: `${tour.durationDays}d`,
          group: "tours",
          onSelect: () => router.push(`/tours/${tour.slug}`),
        })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [open, destinations.length, locale, router]);

  function run(action: () => void) {
    setOpen(false);
    setQuery("");
    action();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[55]">
      <button
        type="button"
        aria-label={th("close")}
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-[color:color-mix(in_oklch,var(--foreground)_45%,transparent)] backdrop-blur-sm"
      />
      <div className="absolute inset-x-0 top-[12vh] mx-auto w-[min(640px,92vw)]">
        <Command
          label={t("title")}
          loop
          className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-popover shadow-xl"
          shouldFilter
        >
          <div className="flex items-center gap-2 border-b border-border px-4">
            <Compass className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              autoFocus
              placeholder={t("placeholder")}
              className="h-12 w-full bg-transparent font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
            />
            <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[56vh] overflow-y-auto p-2">
            <Command.Empty className="px-3 py-6 text-center font-sans text-sm text-muted-foreground">
              {t("empty")}
            </Command.Empty>

            {recent.length > 0 ? (
              <Command.Group heading={t("groups.actions")} className="mb-2">
                <Command.Item
                  onSelect={() => run(() => clearRecent())}
                  className={rowClass}
                >
                  <Trash2 className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {t("actions.recent")}
                </Command.Item>
              </Command.Group>
            ) : null}

            <Command.Group heading={t("groups.destinations")} className="mb-2">
              {destinations.map((item) => (
                <Command.Item
                  key={item.id}
                  value={`${item.label} ${item.hint ?? ""}`}
                  onSelect={() => run(item.onSelect)}
                  className={rowClass}
                >
                  <MapPin className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.hint ? (
                    <span className="text-xs text-muted-foreground">{item.hint}</span>
                  ) : null}
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading={t("groups.tours")} className="mb-2">
              {tours.map((item) => (
                <Command.Item
                  key={item.id}
                  value={`${item.label} ${item.hint ?? ""}`}
                  onSelect={() => run(item.onSelect)}
                  className={rowClass}
                >
                  <Compass className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.hint ? (
                    <span className="text-xs text-muted-foreground">{item.hint}</span>
                  ) : null}
                </Command.Item>
              ))}
            </Command.Group>

            {helpArticles.length > 0 ? (
              <Command.Group heading={t("groups.help")} className="mb-2">
                {helpArticles.map((article) => {
                  const label = locale === "fa" ? article.title.fa : article.title.en;
                  return (
                    <Command.Item
                      key={`${article.category}/${article.slug}`}
                      value={`${article.title.en} ${article.title.fa} ${article.category}`}
                      onSelect={() =>
                        run(() => router.push(`/help/${article.category}/${article.slug}`))
                      }
                      className={rowClass}
                    >
                      <CircleHelp className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      <span className="flex-1">{label}</span>
                      <span className="text-xs text-muted-foreground capitalize">
                        {article.category.replace("-", " ")}
                      </span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ) : null}

            <Command.Group heading={t("groups.pages")} className="mb-2">
              {PAGES.map((page) => (
                <Command.Item
                  key={page.href}
                  value={page.labelKey}
                  onSelect={() => run(() => router.push(page.href))}
                  className={rowClass}
                >
                  <FileText className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {page.labelKey.replace("pages.", "")}
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading={t("groups.actions")}>
              <Command.Item
                value="theme dark mode"
                onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}
                className={rowClass}
              >
                <Moon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {t("actions.theme")}
              </Command.Item>
              <Command.Item
                value="currency usd eur toman"
                onSelect={() => run(() => setCurrency(null))}
                className={rowClass}
              >
                <Languages className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {t("actions.language")}
              </Command.Item>
              <Command.Item
                value="ai concierge ask"
                onSelect={() =>
                  run(() => {
                    setConciergeOpen(true);
                  })
                }
                className={rowClass}
              >
                <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
                {t("askAi")}
              </Command.Item>
            </Command.Group>
          </Command.List>

          <div className="border-t border-border px-4 py-2 font-sans text-[11px] text-muted-foreground">
            {t("hint")}
          </div>
        </Command>
      </div>
    </div>
  );
}

const rowClass = cn(
  "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-sans text-sm text-foreground",
  "data-[selected=true]:bg-muted data-[selected=true]:text-foreground",
);
