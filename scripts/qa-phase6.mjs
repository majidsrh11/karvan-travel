/**
 * Phase 6 screenshot + behaviour QA: the traveler area ("My Karvan").
 *
 * Covers all 16 account routes in both locales, a mobile viewport, overflow,
 * broken images, raw i18n keys and page errors — plus the brief's six flows:
 * a checkout booking appearing in /account/trips and its trip detail, creating
 * and renaming a wishlist collection, a message reply, toggling a notification
 * preference, saving a traveler profile, and the cancel flow.
 *
 * The account area is gated by the persisted demo session (zustand). QA seeds
 * that same `localStorage` key (`karvan-session`) before navigation, the way a
 * signed-in browser would hold it; the signed-out gate itself is checked once
 * with a clean context.
 *
 *   $env:QA_BASE="http://localhost:3005"; node scripts/qa-phase6.mjs
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3005";
const OUT = ".cache/qa/phase-6";

const SESSION = JSON.stringify({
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

const routes = [
  { name: "overview", path: "/account" },
  { name: "trips", path: "/account/trips" },
  { name: "trip-detail", path: "/account/trips/KRN-8H4T2Q" },
  { name: "wishlist", path: "/account/wishlist" },
  { name: "wishlist-collection", path: "/account/wishlist/japan-2027" },
  { name: "payments", path: "/account/payments" },
  { name: "rewards", path: "/account/rewards" },
  { name: "reviews", path: "/account/reviews" },
  { name: "travelers", path: "/account/travelers" },
  { name: "messages", path: "/account/messages" },
  { name: "message-thread", path: "/account/messages/trip-kyoto-2027" },
  { name: "notifications", path: "/account/notifications" },
  { name: "settings-profile", path: "/account/settings/profile" },
  { name: "settings-security", path: "/account/settings/security" },
  { name: "settings-preferences", path: "/account/settings/preferences" },
  { name: "settings-privacy", path: "/account/settings/privacy" },
];

const targets = [];
for (const route of routes) {
  targets.push({ name: `${route.name}-en`, path: route.path });
  targets.push({ name: `${route.name}-fa`, path: `/fa${route.path}` });
}
targets.push({ name: "overview-mobile", path: "/account", width: 390 });
targets.push({ name: "trips-mobile", path: "/account/trips", width: 390 });
targets.push({ name: "trip-detail-mobile", path: "/account/trips/KRN-8H4T2Q", width: 390 });
targets.push({ name: "messages-mobile", path: "/account/messages", width: 390 });
targets.push({ name: "notifications-mobile", path: "/account/notifications", width: 390 });

/** A raw next-intl key rendered as visible text (L-031). */
const RAW_KEY = /^account\.[a-zA-Z0-9_.]+$/;

async function signedContext(browser, width = 1440, locale = "en-US") {
  const context = await browser.newContext({ viewport: { width, height: 900 }, locale });
  await context.addInitScript((session) => {
    window.localStorage.setItem("karvan-session", session);
  }, SESSION);
  return context;
}

async function collect(page) {
  return page.evaluate((rawKeySource) => {
    const rawKey = new RegExp(rawKeySource);
    const main = document.querySelector("main");
    const text = main ? main.innerText : document.body.innerText;
    const rawKeys = text
      .split(/\s+/u)
      .map((token) => token.trim())
      .filter((token) => rawKey.test(token))
      .slice(0, 5);
    return {
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 56) ?? null,
      brokenImages: [...document.querySelectorAll("img")].filter(
        (img) => img.complete && img.naturalWidth === 0,
      ).length,
      dir: document.documentElement.dir,
      rawKeys,
    };
  }, RAW_KEY.source);
}

async function shot(browser, target) {
  const context = await signedContext(browser, target.width ?? 1440, target.path.startsWith("/fa") ? "fa-IR" : "en-US");
  const page = await context.newPage();
  const pageErrors = [];
  const real404s = [];
  const prefetch404s = [];

  page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 180)));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
      pageErrors.push(message.text().slice(0, 180));
    }
  });
  page.on("response", (response) => {
    if (response.status() < 400) return;
    const url = response.url();
    if (url.includes("_rsc=")) prefetch404s.push(url.replace(BASE, ""));
    else real404s.push(`${response.status()} ${url.replace(BASE, "")}`);
  });

  const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "load" });
  const status = response?.status() ?? 0;

  // The account views load their data through the simulated API after
  // hydration, so wait for the page heading instead of a fixed delay (L-044).
  await page.locator("main h1").first().waitFor({ timeout: 15000 }).catch(() => undefined);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });
  const metrics = await collect(page);

  const bad =
    status !== 200 ||
    metrics.overflow ||
    metrics.brokenImages > 0 ||
    metrics.rawKeys.length > 0 ||
    pageErrors.length > 0 ||
    real404s.length > 0;

  console.log(
    `${bad ? "FAIL" : "ok  "} ${target.name.padEnd(26)} ${status} dir=${metrics.dir} overflow=${metrics.overflow} broken=${metrics.brokenImages} rawKeys=${metrics.rawKeys.length} h1=${metrics.h1 ?? "-"}${
      prefetch404s.length ? ` (prefetch:${prefetch404s.length})` : ""
    }${metrics.rawKeys.length ? " KEYS=" + JSON.stringify(metrics.rawKeys) : ""}${
      pageErrors.length ? " ERRORS=" + JSON.stringify(pageErrors) : ""
    }${real404s.length ? " 404s=" + JSON.stringify(real404s) : ""}`,
  );

  await context.close();
  return { bad };
}

/** Signed-out visitors must get a sign-in prompt, not a blank screen. */
async function signedOutGate(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));
  await page.goto(`${BASE}/account`, { waitUntil: "load" });
  await page.getByRole("heading", { name: /sign in/i }).waitFor({ timeout: 10000 }).catch(() => undefined);
  const signInLink = await page.locator('a[href="/login"]').count();
  const text = await page.locator("main").innerText().catch(() => "");
  await page.screenshot({ path: `${OUT}/signed-out-gate.png`, fullPage: true });
  const bad = signInLink === 0 || !/sign in/i.test(text) || errors.length > 0;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"signed-out-gate".padEnd(26)} signInLinks=${signInLink}${errors.length ? " ERRORS=" + JSON.stringify(errors) : ""}`,
  );
  await context.close();
  return { bad };
}

/** Drives the checkout until the success page, then finds the trip in the account. */
async function bookingFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/checkout?step=travelers`, { waitUntil: "load" });
  await page.waitForTimeout(600);

  const firstNames = page.locator('input[autocomplete="given-name"]');
  const lastNames = page.locator('input[autocomplete="family-name"]');
  const count = await firstNames.count();
  for (let index = 0; index < count; index += 1) {
    await firstNames.nth(index).fill("Sara");
    await lastNames.nth(index).fill("Ahmadi");
    await page.locator('input[type="date"]').nth(index * 2).fill("1990-05-12");
    await page.locator('input[type="date"]').nth(index * 2 + 1).fill("2031-05-12");
    await page.locator("input.uppercase.font-mono").nth(index).fill("X1234567");
  }
  await page.getByRole("button", { name: /continue/i }).click();
  await page.waitForTimeout(500);
  const addButtons = page.getByRole("button", { name: /^add$/i });
  if (await addButtons.count()) await addButtons.first().click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.locator("#card-number").waitFor({ timeout: 5000 });
  await page.locator("#card-number").fill("4242424242424242");
  await page.locator("#card-name").fill("SARA AHMADI");
  await page.locator("#card-expiry").fill("12/29");
  await page.locator("#card-cvc").fill("123");
  await page.locator("#billing-postcode").fill("12345");
  const terms = page.getByRole("checkbox").last();
  await terms.click();
  await page.waitForFunction(
    () => [...document.querySelectorAll('input[type="checkbox"]')].some((box) => box.checked),
    undefined,
    { timeout: 5000 },
  );
  await page.getByRole("button", { name: /continue/i }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /confirm and pay/i }).click();
  await page.waitForURL(/\/checkout\/success\/KRN-/, { timeout: 10000 });
  const ref = page.url().split("/").pop() ?? "";
  await page
    .getByText(ref, { exact: false })
    .first()
    .waitFor({ timeout: 10000 })
    .catch(() => undefined);

  // The booking must show up in My Trips after a real navigation.
  await page.goto(`${BASE}/account/trips`, { waitUntil: "load" });
  const inTrips = await page
    .getByText(ref, { exact: false })
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/flow-booking-in-trips.png`, fullPage: true });

  // And its trip detail must open with the boarding pass.
  await page.goto(`${BASE}/account/trips/${ref}`, { waitUntil: "load" });
  const detailVisible = await page
    .getByText("Boarding pass", { exact: false })
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  const refOnDetail = (await page.locator("main").innerText()).includes(ref);
  await page.screenshot({ path: `${OUT}/flow-new-trip-detail.png`, fullPage: true });

  const bad =
    errors.length > 0 ||
    !/^KRN-[2-9A-HJ-NP-Z]{6}$/u.test(ref) ||
    !inTrips ||
    !detailVisible ||
    !refOnDetail;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"booking-to-trip".padEnd(26)} ref=${ref} inTrips=${inTrips} detail=${detailVisible} refOnDetail=${refOnDetail}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function wishlistFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/account/wishlist`, { waitUntil: "load" });
  await page.getByRole("button", { name: /new collection/i }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /new collection/i }).click();
  await page.locator("#new-collection-name").fill("QA Board");
  await page.locator("#new-collection-desc").fill("Created by QA");
  await page.getByRole("button", { name: "Create collection" }).click();
  const created = await page
    .getByRole("heading", { name: "QA Board" })
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);

  const card = page.locator("article", { hasText: "Created by QA" });
  await card.getByLabel("Rename collection").click();
  await card.locator("input").fill("QA Board Renamed");
  await card.getByRole("button", { name: "Save changes" }).click();
  const renamed = await page
    .getByRole("heading", { name: "QA Board Renamed" })
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/flow-wishlist.png`, fullPage: true });

  const persisted = await page.evaluate(() =>
    (window.localStorage.getItem("karvan:account-wishlist-collections") ?? "").includes("QA Board Renamed"),
  );
  const bad = errors.length > 0 || !created || !renamed || !persisted;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"wishlist-create-rename".padEnd(26)} created=${created} renamed=${renamed} persisted=${persisted}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function messageFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/account/messages/trip-kyoto-2027`, { waitUntil: "load" });
  const box = page.getByPlaceholder("Write a message…");
  await box.waitFor({ timeout: 15000 });
  const reply = `QA reply ${Date.now()}`;
  await box.fill(reply);
  await page.getByRole("button", { name: /^send$/i }).click();
  // Wait for the sent bubble in the thread list, not for the text: the textarea
  // still holds the typed text until the simulated API resolves.
  const shown = await page
    .locator("li", { hasText: reply })
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/flow-message-reply.png`, fullPage: true });
  const stored = await page
    .waitForFunction(
      (text) => (window.localStorage.getItem("karvan:account-threads") ?? "").includes(text),
      reply,
      { timeout: 10000 },
    )
    .then(() => true)
    .catch(() => false);
  const bad = errors.length > 0 || !shown || !stored;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"message-reply".padEnd(26)} shown=${shown} stored=${stored}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function notificationFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/account/notifications`, { waitUntil: "load" });
  const checkbox = page.getByRole("checkbox", { name: /Price drops — Email/i });
  await checkbox.waitFor({ timeout: 15000 });
  const before = await checkbox.getAttribute("aria-checked");
  await checkbox.click();
  await page.getByRole("button", { name: "Save changes" }).click();
  const saved = await page
    .getByText("Preferences saved", { exact: false })
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/flow-notification-pref.png`, fullPage: true });
  const after = await page.evaluate(() => {
    const raw = window.localStorage.getItem("karvan:account-notification-prefs");
    if (!raw) return null;
    return JSON.parse(raw).matrix?.deal?.email ?? null;
  });
  const bad = errors.length > 0 || !saved || after !== false || before === "false";
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"notification-preference".padEnd(26)} saved=${saved} before=${before} after=${after}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function travelerFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/account/travelers`, { waitUntil: "load" });
  await page.getByRole("button", { name: /add traveler/i }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /add traveler/i }).click();
  await page.locator("#trav-first").fill("Qa");
  await page.locator("#trav-last").fill("Tester");
  await page.locator("#trav-passport").fill("1234");
  await page.getByRole("button", { name: "Save changes" }).click();
  const shown = await page
    .getByText("Qa Tester", { exact: false })
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/flow-traveler-saved.png`, fullPage: true });
  const stored = await page
    .waitForFunction(
      () => {
        const raw = window.localStorage.getItem("karvan:account-travelers");
        if (!raw) return false;
        try {
          return JSON.parse(raw).some((row) => row.firstName === "Qa" && row.lastName === "Tester");
        } catch {
          return false;
        }
      },
      undefined,
      { timeout: 10000 },
    )
    .then(() => true)
    .catch(() => false);
  const bad = errors.length > 0 || !shown || !stored;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"traveler-save".padEnd(26)} shown=${shown} stored=${stored}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function dateChangeFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/account/trips/KRN-8H4T2Q`, { waitUntil: "load" });
  await page.getByRole("tab", { name: "Manage" }).waitFor({ timeout: 15000 });
  await page.getByRole("tab", { name: "Manage" }).click();
  const select = page.locator("select").first();
  await select.waitFor({ timeout: 5000 });
  const targetId = await select.inputValue();
  const before = await page.evaluate(() => {
    const raw = window.localStorage.getItem("karvan:bookings-overlay");
    return raw ? JSON.parse(raw).find((row) => row.ref === "KRN-8H4T2Q")?.departureId ?? null : null;
  });
  await page.getByRole("button", { name: /change departure/i }).click();
  const moved = await page
    .getByText(/Departure changed/i)
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  const departureId = await page
    .waitForFunction(
      (id) => {
        const raw = window.localStorage.getItem("karvan:bookings-overlay");
        if (!raw) return false;
        return JSON.parse(raw).some((row) => row.ref === "KRN-8H4T2Q" && row.departureId === id);
      },
      targetId,
      { timeout: 10000 },
    )
    .then(() => targetId)
    .catch(() => null);
  // After the reload the new departure is the booking's current one, so it
  // must drop out of the "New departure" select.
  const headerUpdated = await page
    .waitForFunction(
      (id) => {
        const select = document.querySelector("select");
        return Boolean(select) && ![...select.options].some((option) => option.value === id);
      },
      targetId,
      { timeout: 10000 },
    )
    .then(() => true)
    .catch(() => false);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/flow-date-change.png`, fullPage: true });
  const bad =
    errors.length > 0 || !moved || !headerUpdated || !targetId || !departureId || targetId === before;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"date-change".padEnd(26)} moved=${moved} header=${headerUpdated} from=${before} to=${departureId}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function cancelFlow(browser) {
  const context = await signedContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

  await page.goto(`${BASE}/account/trips/KRN-8H4T2Q`, { waitUntil: "load" });
  await page.getByRole("tab", { name: "Manage" }).waitFor({ timeout: 15000 });
  await page.getByRole("tab", { name: "Manage" }).click();
  const refundVisible = await page
    .getByText("Refund estimate", { exact: false })
    .first()
    .waitFor({ timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  await page.getByRole("button", { name: /confirm cancellation/i }).click();
  const cancelled = await page
    .getByText("Booking cancelled", { exact: false })
    .first()
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  const pill = await page
    .getByText("Cancelled", { exact: true })
    .first()
    .waitFor({ timeout: 10000 })
    .then(() => true)
    .catch(() => false);
  await page.screenshot({ path: `${OUT}/flow-cancel.png`, fullPage: true });
  const refundStored = await page
    .waitForFunction(
      () => (window.localStorage.getItem("karvan:account-refunds") ?? "").includes("bkg"),
      undefined,
      { timeout: 10000 },
    )
    .then(() => true)
    .catch(() => false);
  const bad = errors.length > 0 || !refundVisible || !cancelled || !pill || !refundStored;
  console.log(
    `${bad ? "FAIL" : "ok  "} ${"cancel-flow".padEnd(26)} refund=${refundVisible} cancelled=${cancelled} pill=${pill} refundStored=${refundStored}${
      errors.length ? " ERRORS=" + JSON.stringify(errors) : ""
    }`,
  );
  await context.close();
  return { bad };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  let failures = 0;

  for (const target of targets) {
    const { bad } = await shot(browser, target);
    if (bad) failures += 1;
  }

  const flows = [
    await signedOutGate(browser),
    await bookingFlow(browser),
    await wishlistFlow(browser),
    await messageFlow(browser),
    await notificationFlow(browser),
    await travelerFlow(browser),
    await dateChangeFlow(browser),
    await cancelFlow(browser),
  ];
  for (const flow of flows) if (flow.bad) failures += 1;

  await browser.close();
  const total = targets.length + flows.length;
  console.log(`\n${total - failures}/${total} checks clean`);
  if (failures > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
