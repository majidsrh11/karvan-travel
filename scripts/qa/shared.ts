/**
 * Shared helpers for the Phase 8 QA scripts (screens, a11y, links).
 *
 * Routes come from the single route registry (`src/config/routes.ts`), never a
 * hand-kept list. Playwright uses the installed Chrome channel by default
 * (L-009); set QA_CHANNEL to override.
 */
import { readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser, type BrowserContext } from "playwright";
import { hrefFor, routes, type RouteDef } from "../../src/config/routes";

export const BASE = process.env.QA_BASE ?? "http://localhost:3005";
export const QA_CHANNEL = process.env.QA_CHANNEL ?? "chrome";

export const TRAVELER_SESSION = JSON.stringify({
  state: {
    session: {
      role: "traveler",
      email: "sara.ahmadi@example.com",
      name: "Sara Ahmadi",
      onboarded: true,
      trustedDevice: false,
    },
  },
  version: 0,
});

export const ADMIN_SESSION = JSON.stringify({
  state: {
    session: {
      role: "admin",
      email: "daniel@karvanjourneys.example",
      name: "Daniel Rezaei",
      onboarded: true,
      trustedDevice: false,
    },
  },
  version: 0,
});

export type SessionRole = "guest" | "traveler" | "admin";

export interface ExpandedRoute {
  route: RouteDef;
  /** Path inside the locale, e.g. /tours or /admin/bookings/KRN-8H4T2Q */
  path: string;
  /** Locale-prefixed path, e.g. /fa/tours or /tours */
  href: string;
  /** Stable file/id slug, e.g. tours-slug or admin-bookings-ref-edit */
  slug: string;
  locale: "en" | "fa";
  role: SessionRole;
}

export function roleForRoute(route: RouteDef): SessionRole {
  if (route.group === "admin" || route.requiresRole) return "admin";
  if (route.group === "account" || route.requiresAuth) return "traveler";
  return "guest";
}

export function slugForRoute(route: RouteDef): string {
  if (route.path === "/") return "home";
  return route.path
    .replace(/^\//, "")
    .replace(/\[([^\]]+)\]/g, "$1")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function expandRoute(route: RouteDef, locale: "en" | "fa" = "en"): ExpandedRoute {
  const inner = hrefFor(route);
  const href = locale === "fa" ? (inner === "/" ? "/fa" : `/fa${inner}`) : inner;
  return {
    route,
    path: inner,
    href,
    slug: slugForRoute(route),
    locale,
    role: roleForRoute(route),
  };
}

export function allRoutes(locale: "en" | "fa" = "en"): ExpandedRoute[] {
  return routes.map((route) => expandRoute(route, locale));
}

export async function launchBrowser(): Promise<Browser> {
  return chromium.launch({ channel: QA_CHANNEL as "chrome" });
}

const contextCache = new WeakMap<Browser, Map<string, BrowserContext>>();

export async function contextFor(
  browser: Browser,
  options: {
    width: number;
    height?: number;
    locale?: string;
    dark?: boolean;
    role?: SessionRole;
    reducedMotion?: boolean;
  },
): Promise<BrowserContext> {
  const key = JSON.stringify(options);
  let cache = contextCache.get(browser);
  if (!cache) {
    cache = new Map();
    contextCache.set(browser, cache);
  }
  const existing = cache.get(key);
  if (existing) return existing;
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height ?? (options.width < 700 ? 844 : 900) },
    locale: options.locale ?? "en-US",
    colorScheme: options.dark ? "dark" : "light",
    reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
  });
  if (options.role === "traveler" || options.role === "admin") {
    const session = options.role === "admin" ? ADMIN_SESSION : TRAVELER_SESSION;
    await context.addInitScript((value) => {
      window.localStorage.setItem("karvan-session", value);
    }, session);
  }
  cache.set(key, context);
  return context;
}

/** Raw next-intl namespace keys rendered as visible text (L-031). */
export const RAW_KEY_PATTERN =
  /^(admin|account|site|home|homeSections|pages|shell|common|auth|checkout|nav|forms|footer|header|booking|tours|destinations|deals|journal|about|contact|help|legal|system|meta|routes)\.[a-zA-Z0-9_.]+$/;

export async function collectPageMetrics(page: import("playwright").Page) {
  return page.evaluate((patternSource: string) => {
    const rawKey = new RegExp(patternSource);
    const root = document.documentElement;
    const main = document.querySelector("main");
    const text = main ? (main as HTMLElement).innerText : document.body.innerText;
    const rawKeys = [
      ...new Set(
        text
          .split(/\s+/u)
          .map((token) => token.trim().replace(/[.,;:!?()[\]{}"']+$/u, ""))
          .filter((token) => rawKey.test(token)),
      ),
    ].slice(0, 8);
    const brokenImages = [...document.querySelectorAll("img")].filter(
      (img) =>
        img.getClientRects().length > 0 &&
        img.complete &&
        img.naturalWidth === 0 &&
        !img.src.startsWith("data:"),
    ).length;
    const overflow = root.scrollWidth > root.clientWidth + 1;
    const offenders: string[] = [];
    if (overflow) {
      for (const el of [...document.body.querySelectorAll("*")].slice(0, 4000)) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > root.clientWidth + 8 || rect.left < -8) {
          const tag = el.tagName.toLowerCase();
          const cls = (el.getAttribute("class") ?? "").slice(0, 60);
          offenders.push(`${tag}.${cls}`);
          if (offenders.length >= 3) break;
        }
      }
    }
    return {
      overflow,
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      pageHeight: root.scrollHeight,
      dir: root.dir,
      lang: root.lang,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 80) ?? null,
      brokenImages,
      rawKeys,
      offenders,
    };
  }, RAW_KEY_PATTERN.source);
}

export async function runPool<T>(items: T[], concurrency: number, worker: (item: T, index: number) => Promise<void>): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      await worker(items[index]!, index);
    }
  });
  await Promise.all(runners);
}

export function axeScriptPath(): string {
  const pnpmDir = path.resolve("node_modules/.pnpm");
  const candidates: string[] = [];
  if (existsSync(pnpmDir)) {
    for (const entry of readdirSync(pnpmDir)) {
      if (entry.startsWith("axe-core@")) {
        candidates.push(path.join(pnpmDir, entry, "node_modules", "axe-core", "axe.min.js"));
      }
    }
  }
  const hoisted = path.resolve("node_modules/axe-core/axe.min.js");
  if (existsSync(hoisted)) candidates.unshift(hoisted);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      "axe-core was not found in node_modules. Install @axe-core/playwright or axe-core, or add it to devDependencies.",
    );
  }
  return found;
}
