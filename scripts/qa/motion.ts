/**
 * `pnpm qa:motion` — motion audit for every route in the registry.
 *
 * Pass 1 (every route, en): the browser asks for reduced motion. Every element
 * and pseudo-element must have animation and transition durations of 0.05s or
 * less, no infinite animation, and scroll-behavior must be `auto`.
 *
 * Pass 2 (key pages, en): normal motion. Reports the longest transition and
 * any infinite animations, and fails when a single transition runs longer than
 * 1.0s (sluggish, not a deliberate reveal).
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" pnpm qa:motion
 */
import { mkdir, writeFile } from "node:fs/promises";
import { allRoutes, contextFor, launchBrowser, runPool } from "./shared";

interface ReduceResult {
  href: string;
  scrollBehavior: string;
  maxDuration: number;
  longElements: string[];
  infinite: string[];
}

interface NormalResult {
  href: string;
  maxTransition: number;
  longElements: string[];
  infinite: string[];
}

const MAX_REDUCED_SECONDS = 0.05;
const MAX_NORMAL_TRANSITION_SECONDS = 1.0;
/** tsx/esbuild adds a `__name` helper to functions passed to evaluate. */
const EVAL_HELPER = "window.__name = window.__name || function (fn) { return fn; };";

/** Runs in the page: longest animation/transition durations, element + pseudos. */
function inspectDurations(): {
  scrollBehavior: string;
  maxDuration: number;
  maxTransition: number;
  longElements: string[];
  infinite: string[];
} {
  const toSeconds = (value: string): number => {
    let max = 0;
    for (const part of value.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const number = Number.parseFloat(trimmed);
      if (!Number.isFinite(number)) continue;
      const seconds = trimmed.endsWith("ms") ? number / 1000 : number;
      if (seconds > max) max = seconds;
    }
    return max;
  };

  let maxDuration = 0;
  let maxTransition = 0;
  const longElements: string[] = [];
  const infinite: string[] = [];
  const describe = (el: Element, pseudo: string) => {
    const tag = el.tagName.toLowerCase();
    const cls = (el.getAttribute("class") ?? "").split(/\s+/).slice(0, 3).join(".");
    return `${tag}${cls ? `.${cls}` : ""}${pseudo}`;
  };

  for (const el of [...document.body.querySelectorAll("*")].slice(0, 5000)) {
    for (const pseudo of ["", "::before", "::after"]) {
      const style = getComputedStyle(el, pseudo || null);
      const animation = toSeconds(style.animationDuration);
      const transition = toSeconds(style.transitionDuration);
      const iteration = style.animationIterationCount;
      const duration = Math.max(animation, transition);
      if (style.animationName !== "none" && iteration.includes("infinite") && animation > 0.001) {
        if (infinite.length < 5) infinite.push(describe(el, pseudo));
      }
      if (duration > maxDuration) maxDuration = duration;
      if (transition > maxTransition) maxTransition = transition;
      if (duration > 0.05 && longElements.length < 8) {
        longElements.push(`${describe(el, pseudo)} ${duration.toFixed(2)}s`);
      }
    }
  }
  return {
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    maxDuration,
    maxTransition,
    longElements,
    infinite,
  };
}

async function main() {
  await mkdir(".cache/qa", { recursive: true });
  const browser = await launchBrowser();
  const routes = allRoutes("en");
  const reduceResults: ReduceResult[] = [];
  const normalResults: NormalResult[] = [];

  await runPool(routes, 4, async (route) => {
    const context = await contextFor(browser, {
      width: 1440,
      locale: "en-US",
      dark: false,
      role: route.role,
      reducedMotion: true,
    });
    const page = await context.newPage();
    try {
      await page.addInitScript({ content: EVAL_HELPER });
      await page.goto(`${process.env.QA_BASE ?? "http://localhost:3005"}${route.href}`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await page.waitForTimeout(700);
      const info = await page.evaluate(inspectDurations);
      reduceResults.push({
        href: route.href,
        scrollBehavior: info.scrollBehavior,
        maxDuration: info.maxDuration,
        longElements: info.longElements,
        infinite: info.infinite,
      });
    } catch (error) {
      reduceResults.push({
        href: route.href,
        scrollBehavior: "error",
        maxDuration: 0,
        longElements: [String(error).slice(0, 120)],
        infinite: [],
      });
    } finally {
      await page.close();
    }
  });

  const keyRoutes = routes.filter((route) => route.route.keyPage);
  await runPool(keyRoutes, 4, async (route) => {
    const context = await contextFor(browser, {
      width: 1440,
      locale: "en-US",
      dark: false,
      role: route.role,
    });
    const page = await context.newPage();
    try {
      await page.addInitScript({ content: EVAL_HELPER });
      await page.goto(`${process.env.QA_BASE ?? "http://localhost:3005"}${route.href}`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      // Data now arrives through the server data gateway (D-038), so wait for
      // the page to finish loading its data before reading its steady-state
      // transitions (the loading skeleton pulse is a transient 2s animation).
      await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(900);
      const info = await page.evaluate(inspectDurations);
      normalResults.push({
        href: route.href,
        // The normal pass checks transitions (the header says "longest
        // transition"); infinite indicator animations are reported as info and
        // are only a failure under reduced motion.
        maxTransition: info.maxTransition,
        longElements: info.longElements,
        infinite: info.infinite,
      });
    } finally {
      await page.close();
    }
  });

  const reducedFails = reduceResults.filter(
    (result) =>
      result.scrollBehavior !== "auto" ||
      result.maxDuration > MAX_REDUCED_SECONDS ||
      result.infinite.length > 0,
  );
  const normalFails = normalResults.filter(
    (result) => result.maxTransition > MAX_NORMAL_TRANSITION_SECONDS,
  );
  const infiniteInNormal = normalResults.filter((result) => result.infinite.length > 0);

  console.log(`motion reduced: ${reduceResults.length - reducedFails.length}/${reduceResults.length} clean`);
  for (const fail of reducedFails) {
    console.log(
      `  FAIL reduced ${fail.href} max=${fail.maxDuration.toFixed(3)}s scroll=${fail.scrollBehavior} infinite=${fail.infinite.join("|")} ${fail.longElements.join("|")}`,
    );
  }
  console.log(`motion normal (key pages): ${normalResults.length - normalFails.length}/${normalResults.length} under 1.0s`);
  for (const result of normalResults) {
    console.log(
      `  ${result.href} longest=${result.maxTransition.toFixed(2)}s infinite=${result.infinite.length}`,
    );
  }
  for (const fail of normalFails) {
    console.log(`  FAIL normal ${fail.href} longest=${fail.maxTransition.toFixed(2)}s ${fail.longElements.join("|")}`);
  }
  if (infiniteInNormal.length > 0) {
    console.log(`  info: ${infiniteInNormal.length} key pages contain infinite animations (disabled under reduced motion)`);
  }

  await writeFile(
    ".cache/qa/motion-results.json",
    JSON.stringify({ reduceResults, normalResults }, null, 2),
  );

  await browser.close();
  if (reducedFails.length > 0 || normalFails.length > 0) process.exitCode = 1;
}

void main();
