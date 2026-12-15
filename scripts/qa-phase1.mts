/**
 * Phase 1 screenshot QA. Uses the installed Chrome (channel: "chrome")
 * because the Playwright Chromium download timed out on this network.
 *
 *   pnpm exec tsx scripts/qa-phase1.mts
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3000";
const OUT = ".cache/qa/phase-1";

const targets: {
  name: string;
  path: string;
  width: number;
  theme: "light" | "dark";
}[] = [
  { name: "home-en-light", path: "/", width: 1440, theme: "light" },
  { name: "home-en-dark", path: "/", width: 1440, theme: "dark" },
  { name: "home-fa-light", path: "/fa", width: 1440, theme: "light" },
  { name: "home-fa-dark", path: "/fa", width: 1440, theme: "dark" },
  { name: "ds-en-light", path: "/design-system", width: 1440, theme: "light" },
  { name: "ds-en-dark", path: "/design-system", width: 1440, theme: "dark" },
  { name: "ds-fa-light", path: "/fa/design-system", width: 1440, theme: "light" },
  { name: "ds-fa-dark", path: "/fa/design-system", width: 1440, theme: "dark" },
  { name: "ds-en-mobile", path: "/design-system", width: 390, theme: "light" },
  { name: "ds-fa-mobile", path: "/fa/design-system", width: 390, theme: "dark" },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });

  for (const target of targets) {
    const context = await browser.newContext({
      viewport: { width: target.width, height: 900 },
      colorScheme: target.theme,
      locale: target.path.startsWith("/fa") ? "fa-IR" : "en-US",
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto(`${BASE}${target.path}`, { waitUntil: "networkidle" });
    await page.screenshot({
      path: `${OUT}/${target.name}.png`,
      fullPage: true,
    });

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      dir: document.documentElement.dir,
      lang: document.documentElement.lang,
      bg: getComputedStyle(document.body).backgroundColor,
    }));

    console.log(
      JSON.stringify({ name: target.name, ...metrics, overflow: metrics.scrollWidth > metrics.clientWidth, errors }),
    );
    await context.close();
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
