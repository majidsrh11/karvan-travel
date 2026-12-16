/**
 * Screenshot + interaction QA for the three rebuilt areas.
 *
 * Fixes made after the first run of this script:
 *  - "dialog count > 0" was the wrong check: the cookie banner is also a dialog.
 *    The quick view and lightbox are now matched by their aria-label.
 *  - `img === 0` is not a failure: tour cards render the branded placeholder
 *    until their image slots are filled (docs/IMAGES.md, Decision D-011).
 *  - the gallery trigger now uses the gallery namespace, so its label is text.
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3005";
const OUT = ".cache/qa/phase-4b";

const targets = [
  { name: "home-en-full", path: "/" },
  { name: "home-fa-full", path: "/fa" },
  { name: "home-mobile", path: "/", width: 390 },
  { name: "tours-grid", path: "/tours" },
  { name: "tours-fa-grid", path: "/fa/tours" },
  { name: "tour-detail", path: "/tours/kyoto-autumn-lanterns" },
];

/** A dialog is "open" when its aria-label matches, not merely when one exists. */
const GALLERY_SELECTOR = '[role="dialog"][aria-label="Photo gallery"]';

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  const rows = [];

  for (const target of targets) {
    const context = await browser.newContext({
      viewport: { width: target.width ?? 1440, height: 900 },
      locale: target.path.startsWith("/fa") ? "fa-IR" : "en-US",
    });
    const page = await context.newPage();
    const pageErrors = [];
    const real404s = [];

    page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 160)));
    page.on("console", (message) => {
      if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
        pageErrors.push(message.text().slice(0, 160));
      }
    });
    page.on("response", (response) => {
      if (response.status() >= 400 && !response.url().includes("_rsc=")) {
        real404s.push(`${response.status()} ${response.url().replace(BASE, "")}`);
      }
    });

    const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "load" });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });

    const metrics = await page.evaluate(() => {
      // Scan only rendered text: `document.body.textContent` also contains the
      // inline <script> bodies Next injects, which made the raw-key check catch
      // JavaScript identifiers and report a false positive.
      const main = document.querySelector("main");
      const rendered = main ? main.innerText : "";
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        sections: document.querySelectorAll("section").length,
        articles: document.querySelectorAll("article").length,
        images: document.querySelectorAll("img").length,
        placeholders: document.querySelectorAll('[role="img"]').length,
        h1: document.querySelector("h1")?.textContent?.trim().slice(0, 40) ?? null,
        rawKeys: rendered.match(/\b[a-z]+\.(showAll|label|title|body|cta)\b/g)?.slice(0, 5) ?? [],
      };
    });

    rows.push({ name: target.name, status: response?.status() ?? 0, ...metrics, pageErrors, real404s });
    await context.close();
  }

  /* --- interactions --- */
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto(`${BASE}/tours`, { waitUntil: "load" });
  await page.waitForTimeout(700);

  const quickViewCount = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")].filter((button) =>
      (button.getAttribute("aria-label") ?? "").toLowerCase().includes("quick view"),
    );
    if (buttons[0]) buttons[0].click();
    return buttons.length;
  });
  await page.waitForTimeout(500);
  const quickViewOpen = await page.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"]')].some((node) =>
      (node.getAttribute("aria-label") ?? "").length > 0 && !(node.getAttribute("aria-label") ?? "").includes("cookies"),
    ),
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);

  const mapClicked = await page.evaluate(() => {
    const map = [...document.querySelectorAll("button")].find(
      (button) => (button.textContent ?? "").trim() === "Map",
    );
    if (map) map.click();
    return Boolean(map);
  });
  await page.waitForTimeout(600);
  const markers = await page.evaluate(
    () => document.querySelectorAll('button[aria-label*="$"]').length,
  );
  await page.screenshot({ path: `${OUT}/tours-map.png` });

  await page.goto(`${BASE}/tours/kyoto-autumn-lanterns`, { waitUntil: "load" });
  await page.waitForTimeout(800);

  const navItems = await page.evaluate(
    () => document.querySelectorAll('nav[aria-label="Sections"] a').length,
  );
  const routeMap = await page.evaluate(() => document.querySelectorAll('svg[role="img"]').length);

  const galleryClicked = await page.evaluate(() => {
    const trigger = [...document.querySelectorAll("button")].find((button) =>
      (button.textContent ?? "").toLowerCase().includes("show all"),
    );
    if (trigger) trigger.click();
    return Boolean(trigger);
  });
  await page.waitForTimeout(500);
  const lightboxOpen = await page.evaluate(
    (selector) => document.querySelector(selector) !== null,
    GALLERY_SELECTOR,
  );
  await page.screenshot({ path: `${OUT}/tour-lightbox.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const lightboxClosed = await page.evaluate(
    (selector) => document.querySelector(selector) === null,
    GALLERY_SELECTOR,
  );

  /* --- report --- */
  console.log("\n=== pages ===");
  let failed = 0;
  for (const row of rows) {
    const bad =
      row.status !== 200 ||
      row.overflow ||
      row.pageErrors.length > 0 ||
      row.real404s.length > 0 ||
      row.rawKeys.length > 0;
    if (bad) failed += 1;
    console.log(
      `${bad ? "FAIL" : "ok  "} ${row.name.padEnd(16)} ${row.status} sections=${String(row.sections).padStart(2)} articles=${String(row.articles).padStart(2)} img=${row.images} ph=${row.placeholders} overflow=${row.overflow} h1=${row.h1 ?? "-"}${
        row.rawKeys.length ? " RAWKEYS=" + JSON.stringify(row.rawKeys) : ""
      }${row.pageErrors.length ? " ERRORS=" + JSON.stringify(row.pageErrors) : ""}${
        row.real404s.length ? " 404s=" + JSON.stringify(row.real404s) : ""
      }`,
    );
  }

  console.log("\n=== interactions ===");
  console.log(`quick-view buttons=${quickViewCount} opened=${quickViewOpen}`);
  console.log(`map button=${mapClicked} price-markers=${markers}`);
  console.log(`section-nav=${navItems} route-map-svgs=${routeMap}`);
  console.log(`gallery-trigger=${galleryClicked} lightbox-open=${lightboxOpen} closed-on-esc=${lightboxClosed}`);

  await context.close();
  await browser.close();

  const interactionsOk = quickViewOpen && mapClicked && markers > 0 && navItems >= 4 && lightboxOpen && lightboxClosed;
  if (failed > 0 || !interactionsOk) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
