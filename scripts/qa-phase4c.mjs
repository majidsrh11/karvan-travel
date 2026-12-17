/**
 * Verifies the two Phase 4 defects fixed after the audit:
 *  1. /help?q=… must actually filter (form → URL → filtered list).
 *  2. #departures must exist so the tour section nav lands somewhere.
 */
import { chromium } from "playwright";

const BASE = process.env.QA_BASE ?? "http://localhost:3005";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let failed = 0;

/* 1 · help search */
await page.goto(`${BASE}/help`, { waitUntil: "load" });
await page.waitForTimeout(400);
const unfiltered = await page.evaluate(() => ({
  articles: document.querySelectorAll("section ul li a").length,
  heading: [...document.querySelectorAll("h2")].map((h) => h.textContent?.trim()).slice(0, 3),
}));

await page.goto(`${BASE}/help?q=passport`, { waitUntil: "load" });
await page.waitForTimeout(400);
const filtered = await page.evaluate(() => {
  const list = [...document.querySelectorAll("section ul li a")].map((a) => (a.textContent ?? "").trim());
  const input = document.querySelector("#help-search");
  return {
    articles: list.length,
    firstTitles: list.slice(0, 3),
    inputValue: input ? input.value : null,
    heading: [...document.querySelectorAll("h2")].map((h) => h.textContent?.trim()).slice(0, 3),
  };
});

await page.goto(`${BASE}/help?q=zzzznothing`, { waitUntil: "load" });
await page.waitForTimeout(400);
const emptyState = await page.evaluate(() =>
  (document.body.innerText ?? "").toLowerCase().includes("no article matches"),
);

console.log("=== help search ===");
console.log(`unfiltered articles: ${unfiltered.articles}, headings: ${JSON.stringify(unfiltered.heading)}`);
console.log(`?q=passport → articles: ${filtered.articles}, input="${filtered.inputValue}"`);
console.log(`  titles: ${JSON.stringify(filtered.firstTitles)}`);
console.log(`  heading: ${JSON.stringify(filtered.heading)}`);
console.log(`?q=zzzznothing → empty state shown: ${emptyState}`);

const searchOk =
  unfiltered.articles > 0 &&
  filtered.articles > 0 &&
  filtered.articles < unfiltered.articles &&
  filtered.inputValue === "passport" &&
  emptyState;
if (!searchOk) failed += 1;

/* 2 · departures anchor */
await page.goto(`${BASE}/tours/kyoto-autumn-lanterns`, { waitUntil: "load" });
await page.waitForTimeout(600);
const anchor = await page.evaluate(() => {
  const nav = [...document.querySelectorAll('nav[aria-label="Sections"] a')].map((a) => ({
    label: (a.textContent ?? "").trim(),
    href: a.getAttribute("href"),
  }));
  const targets = nav.map((item) => ({
    ...item,
    exists: item.href ? document.getElementById(item.href.replace("#", "")) !== null : false,
  }));
  return targets;
});
console.log("\n=== section nav anchors ===");
for (const item of anchor) console.log(`  ${item.href} → ${item.exists ? "ok" : "MISSING"} (${item.label})`);
const anchorsOk = anchor.length > 0 && anchor.every((item) => item.exists);
if (!anchorsOk) failed += 1;

/* and the click actually scrolls */
const scrolled = await page.evaluate(async () => {
  const link = [...document.querySelectorAll('nav[aria-label="Sections"] a')].find(
    (a) => a.getAttribute("href") === "#departures",
  );
  if (!link) return { clicked: false, moved: false };
  const before = window.scrollY;
  link.click();
  await new Promise((resolve) => setTimeout(resolve, 700));
  return { clicked: true, moved: window.scrollY > before + 100 };
});
console.log(`  click #departures → scrolled: ${scrolled.moved}`);
if (!scrolled.clicked || !scrolled.moved) failed += 1;

await browser.close();
console.log(failed === 0 ? "\nALL GOOD" : `\n${failed} CHECK(S) FAILED`);
if (failed > 0) process.exit(1);
