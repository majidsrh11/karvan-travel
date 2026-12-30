/**
 * `pnpm qa:screens` — screenshot QA for every route in the registry.
 *
 * Key pages run in the full matrix (390 / 768 / 1440 × light / dark × en / fa);
 * every other route runs at 1440-light-en and 390-dark-fa. Screenshots go to
 * `.cache/qa/screens/`, labeled PNG contact sheets to `.cache/qa/sheets/`, and
 * 16 marketplace shots (1440×900) to `marketing/screenshots/`.
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" pnpm qa:screens
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { routes } from "../../src/config/routes";
import {
  BASE,
  collectPageMetrics,
  contextFor,
  expandRoute,
  launchBrowser,
  runPool,
  type ExpandedRoute,
  type SessionRole,
} from "./shared";

const OUT = ".cache/qa/screens";
const SHEETS = ".cache/qa/sheets";
const MARKETING = "marketing/screenshots";

interface Target {
  id: string;
  route: ExpandedRoute;
  width: number;
  dark: boolean;
  locale: "en" | "fa";
  role: SessionRole;
}

function targetsFor(): Target[] {
  const targets: Target[] = [];
  for (const route of routes) {
    const isKey = Boolean(route.keyPage);
    if (isKey) {
      for (const width of [390, 768, 1440]) {
        for (const dark of [false, true]) {
          for (const locale of ["en", "fa"] as const) {
            const expanded = expandRoute(route, locale);
            targets.push({
              id: `${expanded.slug}-${width}-${dark ? "dark" : "light"}-${locale}`,
              route: expanded,
              width,
              dark,
              locale,
              role: expanded.role,
            });
          }
        }
      }
    } else {
      const en = expandRoute(route, "en");
      targets.push({
        id: `${en.slug}-1440-light-en`,
        route: en,
        width: 1440,
        dark: false,
        locale: "en",
        role: en.role,
      });
      const fa = expandRoute(route, "fa");
      targets.push({
        id: `${fa.slug}-390-dark-fa`,
        route: fa,
        width: 390,
        dark: true,
        locale: "fa",
        role: fa.role,
      });
    }
  }
  return targets;
}

interface ShotResult {
  id: string;
  href: string;
  width: number;
  dark: boolean;
  locale: string;
  status: number;
  overflow: boolean;
  brokenImages: number;
  rawKeys: string[];
  pageErrors: string[];
  realErrors: string[];
  prefetchMisses: string[];
  h1: string | null;
  offenders: string[];
}

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await rm(SHEETS, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await mkdir(SHEETS, { recursive: true });
  await mkdir(MARKETING, { recursive: true });

  const targets = targetsFor();
  const browser = await launchBrowser();
  const results: ShotResult[] = [];

  await runPool(targets, 4, async (target) => {
    const context = await contextFor(browser, {
      width: target.width,
      locale: target.locale === "fa" ? "fa-IR" : "en-US",
      dark: target.dark,
      role: target.role,
    });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    const realErrors: string[] = [];
    const prefetchMisses: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 160)));
    page.on("console", (message) => {
      if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
        pageErrors.push(message.text().slice(0, 160));
      }
    });
    page.on("response", (response) => {
      if (response.status() < 400) return;
      const url = response.url();
      if (url.includes("_rsc=")) prefetchMisses.push(url.replace(BASE, ""));
      else realErrors.push(`${response.status()} ${url.replace(BASE, "")}`);
    });

    let status = 0;
    try {
      const response = await page.goto(`${BASE}${target.route.href}`, { waitUntil: "domcontentloaded", timeout: 30000 });
      status = response?.status() ?? 0;
      await page.locator("main h1").first().waitFor({ timeout: 6000 }).catch(() => undefined);
      await page.waitForTimeout(550);
      const metrics = await collectPageMetrics(page);
      await page.screenshot({ path: `${OUT}/${target.id}.png`, fullPage: false });
      results.push({
        id: target.id,
        href: target.route.href,
        width: target.width,
        dark: target.dark,
        locale: target.locale,
        status,
        overflow: metrics.overflow,
        brokenImages: metrics.brokenImages,
        rawKeys: metrics.rawKeys,
        pageErrors,
        realErrors,
        prefetchMisses,
        h1: metrics.h1,
        offenders: metrics.offenders,
      });
    } catch (error) {
      results.push({
        id: target.id,
        href: target.route.href,
        width: target.width,
        dark: target.dark,
        locale: target.locale,
        status,
        overflow: false,
        brokenImages: 0,
        rawKeys: [],
        pageErrors: [...pageErrors, String(error).slice(0, 160)],
        realErrors,
        prefetchMisses,
        h1: null,
        offenders: [],
      });
    }
    await page.close();
  });

  results.sort((a, b) => a.id.localeCompare(b.id));
  await writeFile(".cache/qa/screens-results.json", JSON.stringify(results, null, 2), "utf8");

  const failures = results.filter(
    (result) =>
      result.status !== 200 ||
      result.overflow ||
      result.brokenImages > 0 ||
      result.rawKeys.length > 0 ||
      result.pageErrors.length > 0 ||
      result.realErrors.length > 0,
  );

  for (const failure of failures) {
    const reasons = [
      failure.status !== 200 ? `status=${failure.status}` : "",
      failure.overflow ? `overflow (${failure.offenders.join(", ")})` : "",
      failure.brokenImages > 0 ? `brokenImages=${failure.brokenImages}` : "",
      failure.rawKeys.length ? `rawKeys=${failure.rawKeys.join(",")}` : "",
      failure.pageErrors.length ? `pageErrors=${failure.pageErrors.join(" | ")}` : "",
      failure.realErrors.length ? `http=${failure.realErrors.join(",")}` : "",
    ].filter(Boolean);
    console.log(`FAIL ${failure.id.padEnd(46)} ${failure.href} — ${reasons.join("; ")}`);
  }
  console.log(
    `\nScreens: ${results.length - failures.length}/${results.length} clean` +
      (failures.length ? `, ${failures.length} with issues` : ""),
  );

  await buildSheets(results);
  await buildMarketingShots(browser);

  await browser.close();
  if (failures.length > 0) process.exitCode = 1;
}

/** Composes labeled PNG contact sheets from viewport screenshots. */
async function buildSheets(results: ShotResult[]) {
  const keyRoutes = new Set(routes.filter((route) => route.keyPage).map((route) => route.path));
  const groups = new Map<string, ShotResult[]>();
  for (const route of routes) {
    const slug = route.path === "/" ? "home" : route.path
      .replace(/^\//, "")
      .replace(/\[([^\]]+)\]/g, "$1")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const matches = results.filter((result) => result.id.startsWith(`${slug}-`));
    if (!matches.length) continue;
    if (keyRoutes.has(route.path)) {
      groups.set(`key-${slug}`, matches);
    } else {
      for (let index = 0; index < matches.length; index += 16) {
        groups.set(`route-${slug}-${index / 16 + 1}`, matches.slice(index, index + 16));
      }
    }
  }
  // Collapse the single-item route groups into 16-per-sheet pages.
  const singles: ShotResult[] = [];
  for (const [name, items] of [...groups.entries()]) {
    if (name.startsWith("route-") && items.length <= 2) {
      singles.push(...items);
      groups.delete(name);
    }
  }
  for (let index = 0; index < singles.length; index += 16) {
    groups.set(`routes-${String(index / 16 + 1).padStart(2, "0")}`, singles.slice(index, index + 16));
  }

  const sheetFiles: string[] = [];
  for (const [name, items] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const columns = Math.min(4, items.length);
    const rows = Math.ceil(items.length / columns);
    const cellW = 380;
    const cellH = 260;
    const labelH = 26;
    const gap = 10;
    const width = columns * (cellW + gap) + gap;
    const height = rows * (cellH + labelH + gap) + gap;
    const composites: OverlayOptions[] = [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = gap + col * (cellW + gap);
      const y = gap + row * (cellH + labelH + gap);
      const imagePath = `${OUT}/${item.id}.png`;
      try {
        const thumb = await sharp(imagePath)
          .resize(cellW, cellH, { fit: "contain", background: "#0b1620" })
          .toBuffer();
        composites.push({ input: thumb, left: x, top: y + labelH });
      } catch {
        // missing screenshot: leave empty slot
      }
      const label = `${item.id} · ${item.href}`.slice(0, 58);
      const labelSvg = Buffer.from(
        `<svg width="${cellW}" height="${labelH}"><rect width="100%" height="100%" fill="#0b1620"/><text x="6" y="18" font-family="Arial, sans-serif" font-size="12" fill="#eef2f1">${label
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")}</text></svg>`,
      );
      composites.push({ input: labelSvg, left: x, top: y });
    }
    const fileName = `${name}.png`;
    await sharp({
      create: { width, height, channels: 3, background: { r: 15, g: 27, b: 36 } },
    })
      .composite(composites)
      .png({ quality: 80 })
      .toFile(path.join(SHEETS, fileName));
    sheetFiles.push(fileName);
  }
  const sheetList = await readdir(SHEETS);
  await writeFile(
    path.join(SHEETS, "index.html"),
    `<meta charset="utf-8"><title>Karvan — QA contact sheets</title><style>body{font:15px/1.6 system-ui,sans-serif;background:#111;color:#eee;padding:24px}a{color:#2BC4B8}img{max-width:100%;display:block;margin:12px 0 32px}</style><h1>Screenshot contact sheets</h1>${sheetList
      .filter((name) => name.endsWith(".png"))
      .map((name) => `<h2>${name}</h2><img src="${name}" alt="${name}">`)
      .join("")}`,
    "utf8",
  );
  console.log(`Contact sheets: ${sheetFiles.length} PNG sheets + index.html in ${SHEETS}`);
}

/** 16 polished 1440×900 marketplace shots: 8 pages × (light-en, dark-fa). */
async function buildMarketingShots(browser: Awaited<ReturnType<typeof launchBrowser>>) {
  const shots: { name: string; href: string; role: SessionRole }[] = [
    { name: "home", href: "/", role: "guest" },
    { name: "tours", href: "/tours", role: "guest" },
    { name: "tour-detail", href: "/tours/kyoto-autumn-lanterns", role: "guest" },
    { name: "destinations", href: "/destinations", role: "guest" },
    { name: "deals", href: "/deals", role: "guest" },
    { name: "account-trips", href: "/account/trips", role: "traveler" },
    { name: "admin-dashboard", href: "/admin", role: "admin" },
    { name: "admin-bookings", href: "/admin/bookings", role: "admin" },
  ];
  const variants = [
    { suffix: "light-en", locale: "en" as const, dark: false, localeCode: "en-US" },
    { suffix: "dark-fa", locale: "fa" as const, dark: true, localeCode: "fa-IR" },
  ];
  for (const shot of shots) {
    for (const variant of variants) {
      const href = variant.locale === "fa" ? (shot.href === "/" ? "/fa" : `/fa${shot.href}`) : shot.href;
      const context = await contextFor(browser, {
        width: 1440,
        height: 900,
        locale: variant.localeCode,
        dark: variant.dark,
        role: shot.role,
      });
      const page = await context.newPage();
      await page.goto(`${BASE}${href}`, { waitUntil: "load" });
      await page.locator("main h1").first().waitFor({ timeout: 10000 }).catch(() => undefined);
      await page.waitForTimeout(1200);
      await page.screenshot({
        path: `${MARKETING}/${shot.name}-${variant.suffix}.png`,
        fullPage: false,
      });
      await page.close();
    }
  }
  console.log(`Marketing shots: 16 files in ${MARKETING}/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
