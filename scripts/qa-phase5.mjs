/**
 * Phase 5 screenshot + behaviour QA: checkout, auth and system pages.
 *
 * Like the Phase 4 script it separates REAL 404s (documents/assets) from
 * PREFETCH 404s (`?_rsc=`), so links to Phase 6/7 routes do not poison the run
 * (L-025/L-030). It also drives the checkout far enough to create a booking and
 * verifies the success page and the failed page.
 *
 *   $env:QA_BASE="http://localhost:3005"; node scripts/qa-phase5.mjs
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3005";
const OUT = ".cache/qa/phase-5";

const pages = [
  { name: "checkout-en", path: "/checkout" },
  { name: "checkout-fa", path: "/fa/checkout" },
  { name: "checkout-travelers", path: "/checkout?step=travelers" },
  { name: "checkout-extras", path: "/checkout?step=extras" },
  { name: "checkout-payment", path: "/checkout?step=payment" },
  { name: "checkout-review", path: "/checkout?step=review" },
  { name: "checkout-success", path: "/checkout/success/KRN-8H4T2Q" },
  { name: "checkout-failed", path: "/checkout/failed?reason=declined" },
  { name: "checkout-mobile", path: "/checkout", width: 390 },
  { name: "login-en", path: "/login" },
  { name: "login-fa", path: "/fa/login" },
  { name: "register-en", path: "/register" },
  { name: "register-fa", path: "/fa/register" },
  { name: "forgot-en", path: "/forgot-password" },
  { name: "reset-en", path: "/reset-password?token=demo-reset-token" },
  { name: "reset-invalid", path: "/reset-password?token=short" },
  { name: "verify-en", path: "/verify-email?email=sara.ahmadi@example.com" },
  { name: "two-factor-en", path: "/two-factor" },
  { name: "magic-link-en", path: "/magic-link" },
  { name: "onboarding-en", path: "/onboarding" },
  { name: "maintenance-en", path: "/maintenance" },
  { name: "maintenance-fa", path: "/fa/maintenance" },
  { name: "coming-soon-en", path: "/coming-soon" },
  { name: "offline-en", path: "/offline" },
  { name: "notfound-en", path: "/this-page-does-not-exist" },
  { name: "notfound-fa", path: "/fa/this-page-does-not-exist" },
];

/** String the page must NOT contain: a raw next-intl key rendered as text. */
const RAW_KEY = /^(checkout|auth|system|forms)\.[a-zA-Z0-9_.]+$/;

async function collect(page) {
  return page.evaluate((rawKeySource) => {
    const rawKey = new RegExp(rawKeySource);
    const text = document.body.innerText;
    const rawKeys = text
      .split(/\s/)
      .map((token) => token.trim())
      .filter((token) => rawKey.test(token))
      .slice(0, 5);
    return {
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 56) ?? null,
      images: document.querySelectorAll("img").length,
      brokenImages: [...document.querySelectorAll("img")].filter(
        (img) => img.complete && img.naturalWidth === 0,
      ).length,
      dir: document.documentElement.dir,
      rawKeys,
    };
  }, RAW_KEY.source);
}

async function shot(browser, target) {
  const context = await browser.newContext({
    viewport: { width: target.width ?? 1440, height: 900 },
    locale: target.path.startsWith("/fa") ? "fa-IR" : "en-US",
  });
  const page = await context.newPage();
  const pageErrors = [];
  const real404s = [];
  const prefetch404s = [];

  page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 160)));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
      pageErrors.push(message.text().slice(0, 160));
    }
  });
  page.on("response", (response) => {
    if (response.status() < 400) return;
    const url = response.url();
    // A 404 route answers 404 for its own document on purpose.
    if (target.name.startsWith("notfound") && response.request().resourceType() === "document") return;
    if (url.includes("_rsc=")) prefetch404s.push(url.replace(BASE, ""));
    else real404s.push(`${response.status()} ${url.replace(BASE, "")}`);
  });

  const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "load" });
  const status = response?.status() ?? 0;
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });
  const metrics = await collect(page);

  // A 404 route legitimately answers 404; every other route must be 200.
  const expectedStatus = target.name.startsWith("notfound") ? 404 : 200;

  const bad =
    status !== expectedStatus ||
    metrics.overflow ||
    metrics.brokenImages > 0 ||
    metrics.rawKeys.length > 0 ||
    pageErrors.length > 0 ||
    real404s.length > 0;

  console.log(
    `${bad ? "FAIL" : "ok  "} ${target.name.padEnd(20)} ${status} dir=${metrics.dir} overflow=${metrics.overflow} broken=${metrics.brokenImages} rawKeys=${metrics.rawKeys.length} h1=${metrics.h1 ?? "-"}${
      prefetch404s.length ? ` (prefetch:${prefetch404s.length})` : ""
    }${metrics.rawKeys.length ? " KEYS=" + JSON.stringify(metrics.rawKeys) : ""}${
      pageErrors.length ? " ERRORS=" + JSON.stringify(pageErrors) : ""
    }${real404s.length ? " 404s=" + JSON.stringify(real404s) : ""}`,
  );

  await context.close();
  return { bad };
}

/**
 * Drives the whole checkout: fill travellers, add an extra, pay by card, confirm,
 * then assert the success page shows a fresh KRN reference and no error.
 */
async function bookingFlow(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  const page = await context.newPage();
  const errors = [];

  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/checkout?step=travelers`, { waitUntil: "load" });
  await page.waitForTimeout(600);

  // Lead contact is prefilled from the demo customer; fill the travelers.
  const firstNames = await page.locator('input[autocomplete="given-name"]');
  const lastNames = await page.locator('input[autocomplete="family-name"]');

  // The form starts with 2 travellers (the default party size); fill both.
  const count = await firstNames.count();
  for (let index = 0; index < count; index += 1) {
    await firstNames.nth(index).fill(index === 0 ? "Sara" : "Reza");
    await lastNames.nth(index).fill(index === 0 ? "Ahmadi" : "Ahmadi");
    const dob = page.locator('input[type="date"]').nth(index * 2);
    await dob.fill("1990-05-12");
    const expiry = page.locator('input[type="date"]').nth(index * 2 + 1);
    await expiry.fill("2031-05-12");
    const passport = page.locator('input.uppercase.font-mono').nth(index);
    await passport.fill("X1234567");
  }
  // Pick the first country for every nationality select that is already set; no-op.

  await page.getByRole("button", { name: /continue/i }).click();
  await page.waitForTimeout(500);

  // Extras: add the first insurance tier.
  const addButtons = page.getByRole("button", { name: /^add$/i });
  if (await addButtons.count()) await addButtons.first().click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.locator("#card-number").waitFor({ timeout: 5000 });
  await page.locator("#card-number").fill("4242424242424242");
  await page.locator("#card-name").fill("SARA AHMADI");
  await page.locator("#card-expiry").fill("12/29");
  await page.locator("#card-cvc").fill("123");
  await page.locator("#billing-postcode").fill("12345");
  await page.getByRole("checkbox").last().check();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.waitForTimeout(500);

  // Review → confirm.
  await page.getByRole("button", { name: /confirm and pay/i }).click();
  await page.waitForURL(/\/checkout\/success\/KRN-/, { timeout: 8000 });

  const ref = page.url().split("/").pop();
  // The success page resolves a fresh booking on the client (with simulated
  // API latency), so wait for the reference text instead of a fixed delay.
  const refVisible = await page
    .getByText(ref ?? "", { exact: false })
    .first()
    .waitFor({ timeout: 8000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/booking-flow-success.png`, fullPage: true });
  await context.close();

  const bad = errors.length > 0 || !refVisible || !/^KRN-[2-9A-HJ-NP-Z]{6}$/u.test(ref ?? "");
  console.log(
    `${bad ? "FAIL" : "ok  "} booking-flow         ref=${ref} visible=${refVisible}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  return { bad };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  let failures = 0;

  for (const target of pages) {
    const { bad } = await shot(browser, target);
    if (bad) failures += 1;
  }
  const flow = await bookingFlow(browser);
  if (flow.bad) failures += 1;

  await browser.close();
  console.log(`\n${pages.length + 1 - failures}/${pages.length + 1} checks clean`);
  if (failures > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
