/**
 * `pnpm qa:links` — crawl every route in the registry.
 *
 * Checks: every page returns 200, no `href="#"` / empty anchors, no console
 * errors or page errors, and every internal link found on the pages resolves
 * (no 404). Real HTTP errors are separated from `?_rsc=` prefetch misses
 * (L-030). Uses the installed Chrome channel (L-009).
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" pnpm qa:links
 */
import { mkdir, writeFile } from "node:fs/promises";
import {
  BASE,
  allRoutes,
  contextFor,
  launchBrowser,
  runPool,
} from "./shared";

interface PageResult {
  id: string;
  href: string;
  status: number;
  hashLinks: number;
  emptyLinks: number;
  consoleErrors: string[];
  pageErrors: string[];
  realErrors: string[];
  prefetchMisses: number;
  internalLinks: number;
}

async function main() {
  await mkdir(".cache/qa", { recursive: true });
  const routesToCrawl = allRoutes("en");
  const browser = await launchBrowser();
  const results: PageResult[] = [];
  const discovered = new Map<string, string>(); // href -> source route

  await runPool(routesToCrawl, 4, async (route) => {
    const context = await contextFor(browser, {
      width: 1440,
      locale: "en-US",
      dark: false,
      role: route.role,
    });
    const page = await context.newPage();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const realErrors: string[] = [];
    let prefetchMisses = 0;
    page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 180)));
    page.on("console", (message) => {
      if (message.type() === "error") {
        const text = message.text();
        if (text.includes("Failed to load resource") && text.includes("_rsc=")) {
          prefetchMisses += 1;
        } else if (consoleErrors.length < 3) {
          consoleErrors.push(text.split("\n")[0]!.slice(0, 200));
        }
      }
    });
    page.on("response", (response) => {
      if (response.status() < 400) return;
      const url = response.url();
      if (url.includes("_rsc=")) prefetchMisses += 1;
      else realErrors.push(`${response.status()} ${url.replace(BASE, "")}`);
    });

    let status = 0;
    try {
      const response = await page.goto(`${BASE}${route.href}`, { waitUntil: "domcontentloaded", timeout: 30000 });
      status = response?.status() ?? 0;
      await page.locator("main h1").first().waitFor({ timeout: 6000 }).catch(() => undefined);
      await page.waitForTimeout(500);
      const info = await page.evaluate(() => {
        const anchors = [...document.querySelectorAll("a[href]")];
        const hashLinks = anchors.filter((a) => a.getAttribute("href") === "#").length;
        const emptyLinks = anchors.filter((a) => {
          const href = a.getAttribute("href");
          return href === null || href.trim() === "";
        }).length;
        const internal = anchors
          .map((a) => a.getAttribute("href") ?? "")
          .filter((href) => href.startsWith("/") && !href.startsWith("//") && !href.startsWith("/_next"))
          .map((href) => {
            const url = new URL(href, window.location.origin);
            return url.pathname + (url.search ? url.search : "");
          })
          .filter((href) => !href.includes("_rsc="));
        return { hashLinks, emptyLinks, internal: [...new Set(internal)] };
      });
      for (const link of info.internal) {
        if (!discovered.has(link)) discovered.set(link, route.href);
      }
      const result: PageResult = {
        id: route.slug,
        href: route.href,
        status,
        hashLinks: info.hashLinks,
        emptyLinks: info.emptyLinks,
        consoleErrors,
        pageErrors,
        realErrors,
        prefetchMisses,
        internalLinks: info.internal.length,
      };
      results.push(result);
      const bad =
        status !== 200 ||
        info.hashLinks > 0 ||
        info.emptyLinks > 0 ||
        consoleErrors.length > 0 ||
        pageErrors.length > 0 ||
        realErrors.length > 0;
      if (bad) {
        console.log(
          `FAIL ${route.href.padEnd(48)} status=${status} hash=${info.hashLinks} empty=${info.emptyLinks}${
            consoleErrors.length ? ` console=${JSON.stringify(consoleErrors)}` : ""
          }${pageErrors.length ? ` page=${JSON.stringify(pageErrors)}` : ""}${
            realErrors.length ? ` http=${JSON.stringify(realErrors)}` : ""
          }`,
        );
      }
    } catch (error) {
      results.push({
        id: route.slug,
        href: route.href,
        status,
        hashLinks: 0,
        emptyLinks: 0,
        consoleErrors,
        pageErrors: [...pageErrors, String(error).slice(0, 180)],
        realErrors,
        prefetchMisses,
        internalLinks: 0,
      });
      console.log(`FAIL ${route.href.padEnd(48)} error=${String(error).slice(0, 120)}`);
    }
    await page.close();
  });

  /* Verify every discovered internal link resolves (no 404s). */
  const previous = new Set(routesToCrawl.map((route) => route.href));
  const toCheck = [...discovered.entries()].filter(([href]) => !previous.has(href));
  const linkFailures: { href: string; source: string; status: number }[] = [];
  const checkContext = await contextFor(browser, { width: 1440, locale: "en-US", dark: false, role: "admin" });
  for (const [href, source] of toCheck) {
    try {
      const response = await checkContext.request.get(`${BASE}${href}`, { timeout: 20000 });
      if (response.status() >= 400) {
        linkFailures.push({ href, source, status: response.status() });
      }
    } catch (error) {
      linkFailures.push({ href, source, status: 0 });
      void error;
    }
  }
  for (const failure of linkFailures) {
    console.log(`FAIL link ${failure.href} (from ${failure.source}) -> status=${failure.status}`);
  }

  await writeFile(
    ".cache/qa/links.json",
    JSON.stringify({ pages: results, discoveredLinks: [...discovered.keys()], linkFailures }, null, 2),
    "utf8",
  );

  const pageFailures = results.filter(
    (result) =>
      result.status !== 200 ||
      result.hashLinks > 0 ||
      result.emptyLinks > 0 ||
      result.consoleErrors.length > 0 ||
      result.pageErrors.length > 0 ||
      result.realErrors.length > 0,
  );
  console.log(
    `\nLinks: ${results.length - pageFailures.length}/${results.length} pages clean, ` +
      `${toCheck.length - linkFailures.length}/${toCheck.length} discovered links resolve`,
  );
  await browser.close();
  if (pageFailures.length > 0 || linkFailures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
