/**
 * `pnpm qa:perf` — performance budgets from the brief (§14).
 *
 * Mobile profile: 390×844, 4G network (1.6 Mbps down, 750 kbps up, 150 ms RTT)
 * and 4× CPU slowdown. Budgets: LCP < 2.0s, CLS < 0.05, INP < 200ms, first-load
 * JS ≤ 180 KB (gzip, measured as script transfer bytes).
 *
 * Pages: home, tours listing and a tour detail page (the brief's budget pages),
 * plus two reference pages and the Persian home page. Desktop 1440 without
 * throttling is recorded as information only.
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" pnpm qa:perf
 */
import { mkdir, writeFile } from "node:fs/promises";
import type { Browser, BrowserContext } from "playwright";
import { BASE, expandRoute, launchBrowser } from "./shared";
import { routes } from "../../src/config/routes";

const BUDGET = {
  lcpMs: 2000,
  cls: 0.05,
  inpMs: 200,
  jsBytes: 180 * 1024,
};

interface PerfResult {
  id: string;
  href: string;
  profile: "mobile-4g" | "desktop";
  lcpMs: number;
  cls: number;
  inpMs: number;
  jsBytes: number;
  failures: string[];
}

const INIT_SCRIPT = `
  window.__perf = { lcp: 0, cls: 0, events: [] };
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__perf.cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.events.push(entry.duration);
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  } catch {}
`;

function hrefFor(path: string, locale: "en" | "fa" = "en"): string {
  if (locale === "fa") return path === "/" ? "/fa" : `/fa${path}`;
  return path;
}

function targetPath(pattern: string): string {
  const route = routes.find((entry) => entry.path === pattern);
  if (!route) throw new Error(`Route not found in registry: ${pattern}`);
  return expandRoute(route, "en").path;
}

async function newContext(browser: Browser, mobile: boolean): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    locale: "en-US",
    colorScheme: "light",
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 3 : 1,
  });
  await context.addInitScript(INIT_SCRIPT);
  return context;
}

async function measure(
  browser: Browser,
  id: string,
  path: string,
  locale: "en" | "fa",
  mobile: boolean,
): Promise<PerfResult> {
  const context = await newContext(browser, mobile);
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  const href = hrefFor(path, locale);

  if (mobile) {
    await client.send("Network.enable");
    await client.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }

  await page.goto(`${BASE}${href}`, { waitUntil: "load", timeout: 90000 });
  await page.waitForTimeout(mobile ? 3500 : 2000);

  // Read load metrics BEFORE interacting: a shift 500ms after a click is not
  // input-excluded and would inflate CLS with layout caused by the interaction.
  const load = await page.evaluate(() => {
    const perf = (window as unknown as { __perf: { lcp: number; cls: number } }).__perf;
    const scripts = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter(
      (entry) => entry.initiatorType === "script",
    );
    const jsBytes = scripts.reduce((sum, entry) => sum + entry.transferSize, 0);
    return { lcpMs: Math.round(perf.lcp), cls: Number(perf.cls.toFixed(4)), jsBytes };
  });

  // Interaction for INP: the palette hotkey, then the first in-page button.
  await page.keyboard.press("Control+K");
  await page.waitForTimeout(600);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const firstButton = page.locator("main button").first();
  if ((await firstButton.count()) > 0) {
    await firstButton.click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(600);
  }

  const events = await page.evaluate(() => {
    const perf = (window as unknown as { __perf: { events: number[] } }).__perf;
    return { inpMs: Math.round(Math.max(0, ...perf.events)) };
  });
  const data = { ...load, ...events };

  await context.close();

  const failures: string[] = [];
  if (mobile) {
    if (data.lcpMs >= BUDGET.lcpMs) failures.push(`LCP ${data.lcpMs}ms ≥ ${BUDGET.lcpMs}ms`);
    if (data.cls >= BUDGET.cls) failures.push(`CLS ${data.cls} ≥ ${BUDGET.cls}`);
    if (data.inpMs >= BUDGET.inpMs) failures.push(`INP ${data.inpMs}ms ≥ ${BUDGET.inpMs}ms`);
    if (data.jsBytes > BUDGET.jsBytes) failures.push(`JS ${(data.jsBytes / 1024).toFixed(0)}KB > 180KB`);
  }

  return {
    id,
    href,
    profile: mobile ? "mobile-4g" : "desktop",
    lcpMs: data.lcpMs,
    cls: data.cls,
    inpMs: data.inpMs,
    jsBytes: data.jsBytes,
    failures,
  };
}

async function main() {
  await mkdir(".cache/qa", { recursive: true });
  const browser = await launchBrowser();

  const tourDetail = targetPath("/tours/[slug]");
  const destinationDetail = targetPath("/destinations/[slug]");

  const mobileTargets: { id: string; path: string; locale: "en" | "fa" }[] = [
    { id: "home-en", path: "/", locale: "en" },
    { id: "home-fa", path: "/", locale: "fa" },
    { id: "tours-en", path: "/tours", locale: "en" },
    { id: "tour-detail-en", path: tourDetail, locale: "en" },
    { id: "destinations-en", path: "/destinations", locale: "en" },
    { id: "destination-detail-en", path: destinationDetail, locale: "en" },
  ];
  const desktopTargets: { id: string; path: string }[] = [
    { id: "home-en", path: "/" },
    { id: "tours-en", path: "/tours" },
    { id: "tour-detail-en", path: tourDetail },
  ];

  const results: PerfResult[] = [];
  for (const target of mobileTargets) {
    results.push(await measure(browser, target.id, target.path, target.locale, true));
  }
  for (const target of desktopTargets) {
    results.push(await measure(browser, target.id, target.path, "en", false));
  }

  console.log(
    `perf budgets (mobile 4G, 4× CPU): LCP < ${BUDGET.lcpMs}ms · CLS < ${BUDGET.cls} · INP < ${BUDGET.inpMs}ms · JS ≤ 180KB`,
  );
  for (const result of results) {
    console.log(
      `  ${result.profile} ${result.id}: LCP ${result.lcpMs}ms · CLS ${result.cls} · INP ${result.inpMs}ms · JS ${(result.jsBytes / 1024).toFixed(0)}KB${result.failures.length ? ` — FAIL ${result.failures.join("; ")}` : ""}`,
    );
  }

  const failed = results.filter((result) => result.failures.length > 0);
  await writeFile(
    ".cache/qa/perf-results.json",
    JSON.stringify({ budget: BUDGET, results }, null, 2),
  );
  await browser.close();
  if (failed.length > 0) process.exitCode = 1;
}

void main();
