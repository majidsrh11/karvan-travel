/**
 * Phase 4 screenshot QA over the public site.
 *
 * A "404" in the console is not treated as a page failure on its own: Next
 * prefetches every in-view link, and links to routes that arrive in later phases
 * (/checkout, /account/…, /login) legitimately 404 as prefetches. The script
 * therefore separates REAL 404s (a document or asset requested by the page) from
 * PREFETCH 404s (`?_rsc=` requests) and fails only on the former — see L-025.
 *
 *   $env:QA_BASE="http://localhost:3005"; node scripts/qa-phase4.mjs
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3005";
const OUT = ".cache/qa/phase-4";

const targets = [
  { name: "tours-en", path: "/tours" },
  { name: "tours-fa", path: "/fa/tours" },
  { name: "tours-filtered", path: "/tours?style=cultural&minDays=7&sort=price-asc" },
  { name: "tour-detail-en", path: "/tours/kyoto-autumn-lanterns" },
  { name: "tour-detail-fa", path: "/fa/tours/persia-isfahan-yazd-shiraz" },
  { name: "tour-detail-mobile", path: "/tours/kyoto-autumn-lanterns", width: 390 },
  { name: "destinations-en", path: "/destinations" },
  { name: "destinations-fa", path: "/fa/destinations" },
  { name: "destination-detail", path: "/destinations/kyoto" },
  { name: "travel-style", path: "/travel-styles/cultural" },
  { name: "deals", path: "/deals" },
  { name: "journal", path: "/journal" },
  { name: "journal-article", path: "/journal/what-to-eat-in-isfahan" },
  { name: "about", path: "/about" },
  { name: "contact", path: "/contact" },
  { name: "help", path: "/help" },
  { name: "gift-cards", path: "/gift-cards" },
  { name: "partners", path: "/partners" },
  { name: "careers", path: "/careers" },
  { name: "compare", path: "/compare" },
  { name: "track-booking", path: "/track-booking" },
  { name: "plan-trip", path: "/plan-a-trip" },
  { name: "legal", path: "/legal/booking-conditions" },
  { name: "credits", path: "/credits" },
  { name: "sitemap", path: "/sitemap" },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  const results = [];

  for (const target of targets) {
    const context = await browser.newContext({
      viewport: { width: target.width ?? 1440, height: 900 },
      locale: target.path.startsWith("/fa") ? "fa-IR" : "en-US",
    });
    const page = await context.newPage();
    const pageErrors = [];
    const real404s = [];
    const prefetch404s = [];
    let status = 0;

    page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 140)));
    page.on("console", (message) => {
      // "Failed to load resource" is covered by the response listener below,
      // which knows the URL; keep only genuine script errors here.
      if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
        pageErrors.push(message.text().slice(0, 140));
      }
    });
    page.on("response", (response) => {
      if (response.status() < 400) return;
      const url = response.url();
      if (url.includes("_rsc=")) prefetch404s.push(url.replace(BASE, ""));
      else real404s.push(`${response.status()} ${url.replace(BASE, "")}`);
    });

    const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "load" });
    status = response?.status() ?? 0;
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });

    const metrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 48) ?? null,
      images: document.querySelectorAll("img").length,
      brokenImages: [...document.querySelectorAll("img")].filter(
        (img) => img.complete && img.naturalWidth === 0,
      ).length,
      dir: document.documentElement.dir,
    }));

    results.push({ name: target.name, status, ...metrics, pageErrors, real404s, prefetch404s });
    await context.close();
  }

  await browser.close();

  let failed = 0;
  for (const row of results) {
    const bad =
      row.status !== 200 ||
      row.overflow ||
      row.brokenImages > 0 ||
      row.pageErrors.length > 0 ||
      row.real404s.length > 0;
    if (bad) failed += 1;
    console.log(
      `${bad ? "FAIL" : "ok  "} ${row.name.padEnd(20)} ${row.status} dir=${row.dir} overflow=${row.overflow} broken=${row.brokenImages} img=${String(row.images).padStart(2)} h1=${row.h1 ?? "-"}${
        row.prefetch404s.length ? ` (prefetch-misses:${row.prefetch404s.length})` : ""
      }${row.pageErrors.length ? " ERRORS=" + JSON.stringify(row.pageErrors) : ""}${
        row.real404s.length ? " 404s=" + JSON.stringify(row.real404s) : ""
      }`,
    );
  }
  console.log(`\n${results.length - failed}/${results.length} pages clean`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
