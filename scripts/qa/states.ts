/**
 * `pnpm qa:states` — empty / loading / error states for every client-data route.
 *
 * Only the admin and account routes fetch their data in the browser. For each:
 *   1. loading — the route must show an `aria-busy` panel (LoadingPanel) at
 *      least once while its data loads (mock latency 150–600ms);
 *   2. error — with the demo error switch at 100% (`karvan-demo-error-rate`),
 *      the route must show an error panel (`role="alert"`) with a retry button
 *      and must not leak the raw error text;
 *   3. empty — when the route has a search field in `main`, typing a nonsense
 *      query must show an empty state (`[data-empty-state]`).
 *
 * A route without client data (neither loading nor error seen) is reported as
 * "static" and is not a failure.
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" pnpm qa:states
 */
import { mkdir, writeFile } from "node:fs/promises";
import type { Browser, BrowserContext } from "playwright";
import {
  ADMIN_SESSION,
  BASE,
  TRAVELER_SESSION,
  allRoutes,
  contextFor,
  launchBrowser,
  runPool,
  type ExpandedRoute,
} from "./shared";

const ERROR_RATE_KEY = "karvan-demo-error-rate";
const NONSENSE = "zzzzqqq";
const LOADING_TIMEOUT = 6000;
const ERROR_TIMEOUT = 8000;

interface StateResult {
  href: string;
  role: string;
  loadingSeen: boolean;
  errorSeen: boolean;
  retryButton: boolean;
  rawErrorLeaked: boolean;
  searchable: boolean;
  emptySeen: boolean | null;
  failures: string[];
}

async function errorContext(browser: Browser, role: "traveler" | "admin"): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "en-US",
    colorScheme: "light",
  });
  const session = role === "admin" ? ADMIN_SESSION : TRAVELER_SESSION;
  await context.addInitScript(
    ({ sessionValue, errorKey }) => {
      window.localStorage.setItem("karvan-session", sessionValue as string);
      window.localStorage.setItem(errorKey as string, "1");
    },
    { sessionValue: session, errorKey: ERROR_RATE_KEY },
  );
  return context;
}

async function auditRoute(browser: Browser, route: ExpandedRoute): Promise<StateResult> {
  const result: StateResult = {
    href: route.href,
    role: route.role,
    loadingSeen: false,
    errorSeen: false,
    retryButton: false,
    rawErrorLeaked: false,
    searchable: false,
    emptySeen: null,
    failures: [],
  };

  // 1 + 3: normal network for loading and the empty search state.
  const context = await contextFor(browser, {
    width: 1440,
    locale: "en-US",
    dark: false,
    role: route.role,
  });
  const page = await context.newPage();
  try {
    await page.goto(`${BASE}${route.href}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    try {
      await page.locator('[aria-busy="true"]').first().waitFor({ state: "attached", timeout: LOADING_TIMEOUT });
      result.loadingSeen = true;
    } catch {
      result.loadingSeen = false;
    }
    await page.waitForTimeout(900);

    const search = page.locator('main input[type="search"]').first();
    const isForm = /\/(new|edit)$/.test(route.path);
    if (!isForm && (await search.count()) > 0 && (await search.isVisible())) {
      result.searchable = true;
      await search.fill(NONSENSE);
      // The 250 ms search debounce plus the mock latency now also includes the
      // round trip to the server data gateway (D-038), so wait for the state
      // instead of a fixed delay.
      result.emptySeen = await page
        .locator("[data-empty-state]")
        .first()
        .waitFor({ state: "visible", timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (!result.emptySeen) result.failures.push("empty: no empty state after nonsense search");
    }
  } catch (error) {
    result.failures.push(`normal pass: ${String(error).slice(0, 120)}`);
  } finally {
    await page.close();
  }

  // 2: error switch at 100%.
  const errorCtx = await errorContext(browser, route.role === "admin" ? "admin" : "traveler");
  const errorPage = await errorCtx.newPage();
  try {
    await errorPage.goto(`${BASE}${route.href}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    try {
      await errorPage.locator('[role="alert"] [data-error-panel], [data-error-panel][role="alert"]').first().waitFor({
        state: "visible",
        timeout: ERROR_TIMEOUT,
      });
      result.errorSeen = true;
    } catch {
      result.errorSeen = false;
    }
    if (result.errorSeen) {
      result.retryButton = (await errorPage.locator('[role="alert"] button').count()) > 0;
      const text = await errorPage.locator("main").innerText();
      result.rawErrorLeaked = /MockNetworkError|Simulated network error/i.test(text);
      if (!result.retryButton) result.failures.push("error: panel has no retry button");
      if (result.rawErrorLeaked) result.failures.push("error: raw error text leaked to the page");
    }
    if (result.loadingSeen && !result.errorSeen) {
      result.failures.push("error: loading panel seen, but no error panel at 100% error rate");
    }
  } catch (error) {
    result.failures.push(`error pass: ${String(error).slice(0, 120)}`);
  } finally {
    await errorPage.close();
    await errorCtx.close();
  }

  return result;
}

async function main() {
  await mkdir(".cache/qa", { recursive: true });
  const browser = await launchBrowser();
  const routes = allRoutes("en").filter((route) => route.role !== "guest");
  const results: StateResult[] = [];

  await runPool(routes, 3, async (route) => {
    results.push(await auditRoute(browser, route));
  });

  results.sort((a, b) => a.href.localeCompare(b.href));
  const failed = results.filter((result) => result.failures.length > 0);
  const loadingRoutes = results.filter((result) => result.loadingSeen).length;
  const errorRoutes = results.filter((result) => result.errorSeen).length;
  const searchable = results.filter((result) => result.searchable);
  const emptyOk = searchable.filter((result) => result.emptySeen).length;

  console.log(
    `states: ${results.length - failed.length}/${results.length} routes clean · loading ${loadingRoutes} · error ${errorRoutes} · empty ${emptyOk}/${searchable.length} searchable`,
  );
  for (const fail of failed) {
    console.log(`  FAIL ${fail.href}: ${fail.failures.join("; ")}`);
  }
  for (const route of results) {
    if (!route.loadingSeen && !route.errorSeen) {
      console.log(`  static (no client data) ${route.href}`);
    }
  }

  await writeFile(".cache/qa/states-results.json", JSON.stringify(results, null, 2));
  await browser.close();
  if (failed.length > 0) process.exitCode = 1;
}

void main();
