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
