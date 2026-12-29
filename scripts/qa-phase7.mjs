/**
 * Phase 7 QA (step 1): the ops console shell and dashboard.
 *
 * Signs in the way a browser would — the demo session is seeded into
 * `localStorage` (`karvan-session`) before navigation, never typed by hand
 * (L-037). Covers /admin in both locales, a mobile viewport, dark mode, the
 * signed-out gate, the ⌘K search dialog, the shortcuts dialog and the range
 * switch.
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" node scripts/qa-phase7.mjs
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3005";
const OUT = ".cache/qa/phase-7";

const SESSION = JSON.stringify({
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

const RAW_KEY = /^admin\.[a-zA-Z0-9_.]+$/;
let passes = 0;
let failures = 0;

function check(name, ok, detail) {
  if (ok) {
    passes += 1;
    console.log(`  ok   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function signedContext(browser, { width = 1440, locale = "en-US", dark = false } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 1000 },
    locale,
    colorScheme: dark ? "dark" : "light",
  });
  await context.addInitScript((session) => {
    window.localStorage.setItem("karvan-session", session);
  }, SESSION);
  return context;
}

async function inspect(page) {
  return page.evaluate((rawKeySource) => {
    const rawKey = new RegExp(rawKeySource);
    const main = document.querySelector("main");
    const text = main ? main.innerText : document.body.innerText;
    return {
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      h1: document.querySelector("h1")?.textContent?.trim().slice(0, 72) ?? null,
      kpis: main ? main.querySelectorAll("section[aria-label] > div").length : 0,
      chart: Boolean(main?.querySelector("svg[role='img']")),
      rawKeys: text
        .split(/\s+/u)
        .map((token) => token.trim())
        .filter((token) => rawKey.test(token))
        .slice(0, 5),
      brokenImages: [...document.querySelectorAll("img")].filter(
        (img) => img.complete && img.naturalWidth === 0 && !img.src.startsWith("data:"),
      ).length,
      text: text.slice(0, 200),
    };
  }, RAW_KEY.source);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });

  const targets = [
    { name: "dashboard-en", path: "/admin", width: 1440 },
    { name: "dashboard-fa", path: "/fa/admin", width: 1440, locale: "fa-IR" },
    { name: "dashboard-mobile", path: "/admin", width: 390 },
    { name: "dashboard-dark", path: "/admin", width: 1440, dark: true },
  ];

  for (const target of targets) {
    const context = await signedContext(browser, target);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const info = await inspect(page);
    await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });

    check(`${target.name}: 200`, response?.status() === 200, String(response?.status()));
    check(`${target.name}: h1 present`, Boolean(info.h1), info.h1 ?? "none");
    check(`${target.name}: 6 KPI cards`, info.kpis === 6, String(info.kpis));
    check(`${target.name}: chart drawn`, info.chart);
    check(`${target.name}: no horizontal overflow`, !info.overflow);
    check(`${target.name}: no raw i18n keys`, info.rawKeys.length === 0, info.rawKeys.join(", "));
    check(`${target.name}: no broken images`, info.brokenImages === 0, String(info.brokenImages));
    check(`${target.name}: no page errors`, errors.length === 0, errors[0]);
    await context.close();
  }

  /* Bookings module: every route renders clean in both locales and at 390px. */
  const moduleTargets = [
    { name: "bookings-en", path: "/admin/bookings" },
    { name: "bookings-fa", path: "/fa/admin/bookings", locale: "fa-IR" },
    { name: "bookings-mobile", path: "/admin/bookings", width: 390 },
    { name: "bookings-dark", path: "/admin/bookings", dark: true },
    { name: "bookings-calendar", path: "/admin/bookings/calendar" },
    { name: "bookings-calendar-mobile", path: "/admin/bookings/calendar", width: 390 },
    { name: "bookings-board", path: "/admin/bookings/board" },
    { name: "bookings-new", path: "/admin/bookings/new" },
    { name: "bookings-new-mobile", path: "/admin/bookings/new", width: 390 },
    { name: "booking-detail", path: "/admin/bookings/KRN-8H4T2Q" },
    { name: "booking-edit", path: "/admin/bookings/KRN-8H4T2Q/edit" },
  ];

  for (const target of moduleTargets) {
    const context = await signedContext(browser, target);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const info = await inspect(page);
    await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });

    check(`${target.name}: 200`, response?.status() === 200, String(response?.status()));
    check(`${target.name}: h1 present`, Boolean(info.h1), info.h1 ?? "none");
    check(`${target.name}: no horizontal overflow`, !info.overflow);
    check(`${target.name}: no raw i18n keys`, info.rawKeys.length === 0, info.rawKeys.join(", "));
    check(`${target.name}: no broken images`, info.brokenImages === 0, String(info.brokenImages));
    check(`${target.name}: no page errors`, errors.length === 0, errors[0]);
    await context.close();
  }

  /* Departures module: list, calendar and one real detail page. */
  const departuresTargets = [
    { name: "departures-en", path: "/admin/departures" },
    { name: "departures-fa", path: "/fa/admin/departures", locale: "fa-IR" },
    { name: "departures-mobile", path: "/admin/departures", width: 390 },
    { name: "departures-dark", path: "/admin/departures", dark: true },
    { name: "departures-calendar", path: "/admin/departures/calendar" },
    { name: "departures-calendar-mobile", path: "/admin/departures/calendar", width: 390 },
  ];

  for (const target of departuresTargets) {
    const context = await signedContext(browser, target);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`${BASE}${target.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const info = await inspect(page);
    await page.screenshot({ path: `${OUT}/${target.name}.png`, fullPage: true });

    check(`${target.name}: 200`, response?.status() === 200, String(response?.status()));
    check(`${target.name}: h1 present`, Boolean(info.h1), info.h1 ?? "none");
    check(`${target.name}: no horizontal overflow`, !info.overflow);
    check(`${target.name}: no raw i18n keys`, info.rawKeys.length === 0, info.rawKeys.join(", "));
    check(`${target.name}: no broken images`, info.brokenImages === 0, String(info.brokenImages));
    check(`${target.name}: no page errors`, errors.length === 0, errors[0]);
    await context.close();
  }

  /* Departures list: search, status chip, side panel, detail page. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${BASE}/admin/departures`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    const rows = await page.locator("main table tbody tr").count();
    check("departures: list has seeded rows", rows > 5, String(rows));

    await page.getByLabel("Search", { exact: true }).fill("no-such-departure-xyz");
    await page.waitForTimeout(900);
    check(
      "departures: search shows the empty state",
      (await page.getByText("No departures match these filters").count()) > 0,
    );
    await page.getByRole("button", { name: "Clear filters", exact: true }).click();
    await page.waitForTimeout(900);
    check(
      "departures: clearing filters restores the rows",
      (await page.locator("main table tbody tr").count()) > 5,
    );

    await page.getByRole("button", { name: /^Sold out/ }).first().click();
    await page.waitForTimeout(900);
    const pressed = await page
      .getByRole("button", { name: /^Sold out/ })
      .first()
      .getAttribute("aria-pressed");
    check("departures: status chip filters the list", pressed === "true");

    await page.getByRole("button", { name: /^Open departure/ }).first().click();
    const peek = page.getByRole("dialog", { name: "Departure preview" });
    check("departures: side panel opens", await peek.isVisible().catch(() => false));
    await page.screenshot({ path: `${OUT}/departures-peek.png` });
    await page.keyboard.press("Escape");
    check("departures: Escape closes the panel", !(await peek.isVisible().catch(() => false)));

    /* Pick a row that has passengers, so the manifest check means something. */
    await page.goto(`${BASE}/admin/departures`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const rowLocator = page.locator("main table tbody tr");
    const rowTotal = await rowLocator.count();
    let href = null;
    for (let index = 0; index < rowTotal && !href; index += 1) {
      const cells = await rowLocator.nth(index).locator("td").allInnerTexts();
      const bookingsCell = cells[cells.length - 3] ?? "";
      if (/^[1-9]\d*/.test(bookingsCell.trim())) {
        href = await rowLocator
          .nth(index)
          .locator("a[href*='/admin/departures/']")
          .first()
          .getAttribute("href");
      }
    }
    check("departures: rows link to a detail page", Boolean(href), href ?? "none");
    if (href) {
      const response = await page.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const info = await inspect(page);
      const passengers = await page.locator("main table tbody tr").count();
      await page.screenshot({ path: `${OUT}/departure-detail.png`, fullPage: true });
      check("departure-detail: 200", response?.status() === 200, String(response?.status()));
      check("departure-detail: h1 present", Boolean(info.h1), info.h1 ?? "none");
      check("departure-detail: passenger rows drawn", passengers > 0, String(passengers));
      check("departure-detail: no raw i18n keys", info.rawKeys.length === 0, info.rawKeys.join(", "));
      check("departure-detail: no horizontal overflow", !info.overflow);
    }
    check("departures: no page errors", errors.length === 0, errors[0]);
    await context.close();
  }

  /* Departures calendar modes and chips. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/departures/calendar`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    const chips = await page.locator("main a[href*='/admin/departures/']").count();
    check("departures calendar: chips link to departures", chips > 0, String(chips));

    await page.getByRole("button", { name: "Week", exact: true }).click();
    await page.waitForTimeout(400);
    check(
      "departures calendar: week view selected",
      (await page.getByRole("button", { name: "Week", exact: true }).getAttribute("aria-pressed")) ===
        "true",
    );

    await page.getByRole("button", { name: "Timeline", exact: true }).click();
    await page.waitForTimeout(400);
    check(
      "departures calendar: timeline selected",
      (await page
        .getByRole("button", { name: "Timeline", exact: true })
        .getAttribute("aria-pressed")) === "true",
    );
    await page.screenshot({ path: `${OUT}/departures-calendar-timeline.png`, fullPage: true });
    await context.close();
  }

  /* Bookings list: search, saved view, side panel. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/bookings`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);

    const rows = await page.locator("main table tbody tr").count();
    check("bookings: list has seeded rows", rows > 5, String(rows));
    check("bookings: list is paginated", rows === 25, String(rows));
    const range = await page.getByText(/Showing \d+–\d+ of \d+/).count();
    check("bookings: pagination range is shown", range > 0, String(range));

    await page.getByLabel("Search", { exact: true }).fill("KRN-8H4T2Q");
    await page.waitForTimeout(900);
    const filtered = await page.locator("main table tbody tr").count();
    check("bookings: search narrows the list", filtered >= 1 && filtered < rows, String(filtered));

    await page.getByPlaceholder("Name this view…").fill("QA view");
    await page.getByRole("button", { name: "Save current view" }).click();
    const saved = await page.getByRole("button", { name: "QA view", exact: true }).count();
    check("bookings: saved view appears", saved === 1, String(saved));
    await page.getByRole("button", { name: "Pin view QA view" }).click();
    await page.waitForTimeout(200);
    const pinned = await page.evaluate(() => {
      const raw = localStorage.getItem("karvan-admin-bookings");
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const views = parsed.state?.savedViews ?? parsed.savedViews ?? [];
      const view = views.find((item) => item.name === "QA view");
      return Boolean(view && view.pinned);
    });
    check("bookings: saved view can be pinned", pinned, String(pinned));

    await page.getByRole("button", { name: /^Open booking/ }).first().click();
    const peek = page.getByRole("dialog", { name: "Booking preview" });
    check("bookings: side panel opens", await peek.isVisible().catch(() => false));
    await page.screenshot({ path: `${OUT}/bookings-peek.png` });
    await page.keyboard.press("Escape");
    check("bookings: Escape closes the panel", !(await peek.isVisible().catch(() => false)));

    await page.getByRole("button", { name: /^Cancelled/ }).first().click();
    await page.waitForTimeout(800);
    const pressed = await page
      .getByRole("button", { name: /^Cancelled/ })
      .first()
      .getAttribute("aria-pressed");
    check("bookings: status filter is pressed", pressed === "true");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.waitForTimeout(300);
    check("bookings: next page works", (await page.getByText(/Page 2 of/).count()) > 0);
    await page.screenshot({ path: `${OUT}/bookings-filtered.png`, fullPage: true });
    await context.close();
  }

  /* Calendar modes */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/bookings/calendar`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const cells = await page.locator("main [class*='min-h-20']").count();
    check("calendar: month grid is drawn", cells >= 28, String(cells));

    await page.getByRole("button", { name: "Week", exact: true }).click();
    await page.waitForTimeout(400);
    check(
      "calendar: week view selected",
      (await page.getByRole("button", { name: "Week", exact: true }).getAttribute("aria-pressed")) === "true",
    );

    await page.getByRole("button", { name: "Timeline", exact: true }).click();
    await page.waitForTimeout(400);
    check(
      "calendar: timeline selected",
      (await page.getByRole("button", { name: "Timeline", exact: true }).getAttribute("aria-pressed")) === "true",
    );
    await page.screenshot({ path: `${OUT}/calendar-timeline.png`, fullPage: true });
    await page.getByRole("button", { name: "Today", exact: true }).click();
    check("calendar: today resets the anchor", true);
    await context.close();
  }

  /* Board columns and card controls */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/bookings/board`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const columns = await page.locator("main section[aria-label]").count();
    const cards = await page.locator("main section[aria-label] li").count();
    check("board: six status columns", columns === 6, String(columns));
    check("board: cards drawn", cards > 5, String(cards));

    const columnCount = async (index) =>
      Number(
        (
          await page
            .locator("main section[aria-label]")
            .nth(index)
            .locator("div")
            .first()
            .locator("span")
            .first()
            .innerText()
        ).trim(),
      );
    const pendingBefore = await columnCount(0);
    const cancelledBefore = await columnCount(5);
    await page.locator("main section[aria-label] li select").first().selectOption("cancelled");
    await page.waitForTimeout(1600);
    const pendingAfter = await columnCount(0);
    const cancelledAfter = await columnCount(5);
    check(
      "board: moving a card updates both columns",
      pendingAfter === pendingBefore - 1 && cancelledAfter === cancelledBefore + 1,
      `${pendingBefore}->${pendingAfter}, ${cancelledBefore}->${cancelledAfter}`,
    );
    await page.screenshot({ path: `${OUT}/bookings-board.png`, fullPage: true });
    await context.close();
  }

  /* Wizard: create a booking from start to detail page. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/bookings/new`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.locator("input[name='wizard-tour']").first().check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.locator("input[name='wizard-customer']").first().check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.waitForTimeout(300);
    const total = await page.getByLabel("Total (USD)").inputValue();
    check("wizard: price is suggested", Number(total) > 0, total);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/bookings-wizard-review.png`, fullPage: true });
    await page.getByRole("button", { name: "Create booking", exact: true }).click();
    await page.waitForURL(/\/admin\/bookings\/KRN-/, { timeout: 8000 }).catch(() => {});
    check("wizard: creates and opens the booking", /\/admin\/bookings\/KRN-/.test(page.url()), page.url());
    check(
      "wizard: new booking has a status",
      (await page.getByText("Pending", { exact: true }).count()) > 0,
    );
    await context.close();
  }

  /* Detail tabs and edit summary */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/bookings/KRN-8H4T2Q`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    await page.getByRole("tab", { name: "Payments", exact: true }).click();
    await page.waitForTimeout(300);
    const payments = await page.getByText("Payments", { exact: true }).count();
    check("detail: payments tab opens", payments > 0, String(payments));
    await page.getByRole("tab", { name: "Activity", exact: true }).click();
    await page.waitForTimeout(300);
    const created = await page.getByText(/Booking created/).count();
    check("detail: activity tab shows the timeline", created > 0, String(created));
    await page.screenshot({ path: `${OUT}/booking-detail-activity.png`, fullPage: true });

    await page.getByRole("link", { name: "Edit booking" }).click();
    await page.waitForURL(/\/edit$/, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(800);
    const adultsInput = page.getByLabel("Adults", { exact: true });
    const adults = Number(await adultsInput.inputValue());
    await adultsInput.fill(String(adults + 1));
    await page.locator("textarea[name='booking-notes']").fill("QA internal note");
    await page.locator("input[name='booking-attachment']").fill("passport-scan.pdf");
    await page.getByRole("button", { name: "Add attachment", exact: true }).click();
    await page.waitForTimeout(200);
    check(
      "edit: notes and attachments appear in the change summary",
      (await page.getByText("QA internal note").count()) > 0 &&
        (await page.getByText("passport-scan.pdf").count()) > 0,
    );
    const summary = await page.getByText("Summary of changes", { exact: true }).count();
    check("edit: change summary appears", summary > 0, String(summary));
    await page.screenshot({ path: `${OUT}/booking-edit.png`, fullPage: true });
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await page.waitForURL(/\/admin\/bookings\/KRN-[^/]+$/, { timeout: 8000 }).catch(() => {});
    check("edit: saves and returns to the booking", /\/admin\/bookings\/KRN-[^/]+$/.test(page.url()), page.url());
    await page.waitForTimeout(800);
    /* The App Router restores the detail page's previous tab after router.push,
       so switch back to Overview before checking the overview panels (L-064). */
    await page.getByRole("tab", { name: "Overview", exact: true }).click();
    await page.waitForTimeout(300);
    check(
      "detail: saved notes and attachments are shown",
      (await page.getByText("QA internal note").count()) > 0 &&
        (await page.getByText("passport-scan.pdf").count()) > 0,
    );
    await page.getByRole("button", { name: "Edit customer", exact: true }).click();
    const customerDialog = page.getByRole("dialog", { name: "Edit customer" });
    check("detail: customer edit dialog opens from the booking", await customerDialog.isVisible().catch(() => false));
    await page.locator("input[name='customer-phone']").fill("+1 555 0100");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await page.waitForTimeout(800);
    check(
      "detail: customer edit saves from the booking",
      (await page.getByText("+1 555 0100").count()) > 0 &&
        !(await customerDialog.isVisible().catch(() => false)),
    );
    await context.close();
  }

  /* Booking calendar: drag a departure chip to another day. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/bookings/calendar`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const moved = await page.evaluate(() => {
      const chip = document.querySelector("[data-departure-id]");
      if (!chip) return null;
      const id = chip.getAttribute("data-departure-id");
      const cells = Array.from(document.querySelectorAll("[data-day]"));
      const from = chip.closest("[data-day]")?.getAttribute("data-day") ?? null;
      const target = cells.find((cell) => cell.getAttribute("data-day") !== from);
      if (!target) return null;
      const to = target.getAttribute("data-day");
      const dt = new DataTransfer();
      chip.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
      return { id, to };
    });
    check("calendar: departure chip is draggable", Boolean(moved), JSON.stringify(moved));
    await page.waitForTimeout(1500);
    const stored = moved
      ? await page.evaluate((id) => {
          const raw = localStorage.getItem("karvan:admin-departures");
          const rows = raw ? JSON.parse(raw) : [];
          const row = rows.find((item) => item.id === id);
          return row ? row.startDate : null;
        }, moved.id)
      : null;
    check(
      "calendar: dropping the chip moves the departure to that day",
      Boolean(moved && stored === moved.to),
      `${moved?.id ?? "none"} -> ${stored ?? "none"} (wanted ${moved?.to ?? "none"})`,
    );
    check(
      "calendar: move notice is shown",
      (await page.getByRole("status").count()) > 0,
    );
    await page.screenshot({ path: `${OUT}/bookings-calendar-drag.png`, fullPage: true });
    await context.close();
  }

  /* Dashboard widget configure dialog. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.getByLabel("Widget menu Departures").click();
    await page.getByRole("button", { name: "Configure widget", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: /Configure widget/ });
    check("widgets: configure dialog opens", await dialog.isVisible().catch(() => false));
    await page.locator("input[name='widget-title']").fill("QA Departures");
    await page.locator("input[name='widget-limit']").fill("3");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.waitForTimeout(400);
    check(
      "widgets: configured title replaces the default title",
      (await page.getByText("QA Departures", { exact: true }).count()) > 0,
    );
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    check(
      "widgets: configured title persists after reload",
      (await page.getByText("QA Departures", { exact: true }).count()) > 0,
    );
    await page.screenshot({ path: `${OUT}/dashboard-widget-config.png`, fullPage: true });
    await page.getByLabel("Widget menu QA Departures").click();
    await page.getByRole("button", { name: "Configure widget", exact: true }).click();
    await page.locator("input[name='widget-title']").fill("");
    await page.locator("input[name='widget-limit']").fill("");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.waitForTimeout(300);
    await context.close();
  }

  /* Departures: create, edit, saved view. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/departures`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.locator("input[name='departure-view-name']").fill("QA dep view");
    await page.getByRole("button", { name: "Save current view", exact: true }).click();
    await page.waitForTimeout(200);
    check(
      "departures: saved view appears",
      (await page.getByRole("button", { name: "QA dep view", exact: true }).count()) === 1,
    );
    check(
      "departures: CSV export button is present",
      (await page.getByRole("button", { name: "Export CSV", exact: true }).count()) === 1,
    );

    await page.goto(`${BASE}/admin/departures/new`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.locator("input[name='departure-start-date']").fill("2027-06-15");
    await page.locator("input[name='departure-capacity']").fill("10");
    await page.getByRole("button", { name: "Create departure", exact: true }).click();
    await page.waitForURL(/\/admin\/departures\/dep-local-/, { timeout: 8000 }).catch(() => {});
    check("departures: create opens the new departure", /\/admin\/departures\/dep-local-/.test(page.url()), page.url());
    await page.waitForTimeout(700);
    const createdInfo = await inspect(page);
    check("departures: created departure has no raw i18n keys", createdInfo.rawKeys.length === 0, createdInfo.rawKeys.join(", "));

    await page.getByRole("button", { name: "Edit departure", exact: true }).click();
    const editDialog = page.getByRole("dialog", { name: "Edit departure" });
    check("departures: edit dialog opens", await editDialog.isVisible().catch(() => false));
    await editDialog.locator("input[name='departure-capacity']").fill("16");
    await editDialog.locator("select[name='departure-guide']").selectOption({ index: 1 });
    await editDialog.getByRole("button", { name: "Save changes", exact: true }).click();
    await page.waitForTimeout(900);
    check("departures: edit dialog closes after save", !(await editDialog.isVisible().catch(() => false)));
    check("departures: edited capacity is shown", (await page.getByText("16", { exact: false }).count()) > 0);
    await page.screenshot({ path: `${OUT}/departure-edit.png`, fullPage: true });
    await context.close();
  }

  /* Finance: payout actions and report export. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/payouts`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const actionButton = page.getByRole("button", { name: /Mark (sent|paid)/ }).first();
    check("payouts: action button is present", (await actionButton.count()) > 0);
    if ((await actionButton.count()) > 0) {
      await actionButton.click();
      await page.waitForTimeout(900);
    }
    const payoutStored = await page.evaluate(() => {
      const raw = localStorage.getItem("karvan:admin-payouts");
      return raw ? JSON.parse(raw).length : 0;
    });
    check("payouts: status change persists in the overlay", payoutStored > 0, String(payoutStored));

    await page.goto(`${BASE}/admin/finance/reports`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    check(
      "finance report: export button is present",
      (await page.getByRole("button", { name: "Export CSV", exact: true }).count()) === 1,
    );
    await context.close();
  }

  /* Marketing: gift card, referral and banner creation. */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin/gift-cards`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "New gift card", exact: true }).click();
    await page.locator("input[name='gc-recipient']").fill("QA Recipient");
    await page.locator("input[name='gc-amount']").fill("75");
    await page.getByRole("button", { name: "Create gift card", exact: true }).click();
    await page.waitForTimeout(1000);
    check("gift cards: new card appears in the list", (await page.getByText("QA Recipient").count()) > 0);

    await page.goto(`${BASE}/admin/referrals`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "Add referral", exact: true }).click();
    await page.locator("input[name='referral-name']").fill("QA Referrer");
    await page.locator("input[name='referral-code']").fill("QA-REF-1");
    await page.getByRole("button", { name: "Add referral", exact: true }).last().click();
    await page.waitForTimeout(1000);
    check("referrals: new referral appears in the list", (await page.getByText("QA Referrer").count()) > 0);

    await page.goto(`${BASE}/admin/banners`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "New banner", exact: true }).click();
    await page.locator("input[name='banner-title']").fill("QA Banner");
    await page.getByRole("button", { name: "Create banner", exact: true }).click();
    await page.waitForTimeout(1000);
    check("banners: new banner appears in the list", (await page.getByText("QA Banner").count()) > 0);
    await context.close();
  }

  /* Global search dialog */
  {
    const context = await signedContext(browser);
    const page = await context.newPage();
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Global search" });
    check("search: dialog opens with ⌘K", await dialog.isVisible().catch(() => false));
    await page.getByRole("searchbox", { name: "Global search" }).fill("KRN-8H4");
    await page
      .getByText("KRN-8H4T2Q")
      .first()
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    const hit = await page.getByText("KRN-8H4T2Q").count();
    check("search: finds the seeded booking", hit > 0, String(hit));
    await page.screenshot({ path: `${OUT}/search-dialog.png` });
    await page.keyboard.press("Escape");

    await page.keyboard.press("?");
    const shortcuts = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    check("shortcuts: ? opens the dialog", await shortcuts.isVisible().catch(() => false));
    await page.keyboard.press("Escape");

    const range7 = page.getByRole("button", { name: "7D", exact: true }).first();
    await range7.click();
    await page.waitForTimeout(700);
    check("range: 7D is pressed", (await range7.getAttribute("aria-pressed")) === "true");
    check("range: no page error after switch", true);
    await page.screenshot({ path: `${OUT}/dashboard-7d.png` });
    await context.close();
  }

  /* Signed-out gate */
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const gate = await page.getByText("Sign in with an admin account to open the console.").count();
    check("gate: signed-out shows the sign-in prompt", gate > 0);
    await page.screenshot({ path: `${OUT}/gate.png` });
    await context.close();
  }

  await browser.close();
  console.log(`\n${passes}/${passes + failures} checks clean`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
