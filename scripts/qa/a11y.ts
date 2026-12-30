/**
 * `pnpm qa:a11y` — axe-core on every route in the registry.
 *
 * Fails on any serious or critical violation (WCAG 2.2 AA + best practice
 * tags). Every route runs at 1440-light-en; key pages also run at
 * 390-dark-fa. Uses the axe-core copy already in node_modules (pulled in by
 * the ESLint jsx-a11y plugin) and the installed Chrome channel (L-009).
 *
 *   PORT=3005 pnpm start
 *   QA_BASE="http://localhost:3005" pnpm qa:a11y
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { routes } from "../../src/config/routes";
import {
  BASE,
  allRoutes,
  axeScriptPath,
  contextFor,
  expandRoute,
  launchBrowser,
  runPool,
  type ExpandedRoute,
  type SessionRole,
} from "./shared";

interface A11yResult {
  id: string;
  href: string;
  serious: { id: string; impact: string; nodes: number; help: string; sample?: string[] }[];
  all: number;
  error?: string;
}

interface Target {
  id: string;
  route: ExpandedRoute;
  width: number;
  dark: boolean;
  locale: "en" | "fa";
  role: SessionRole;
}

async function main() {
  await mkdir(".cache/qa", { recursive: true });
  const axeSource = await readFile(axeScriptPath(), "utf8");
  const targets: Target[] = [];
  for (const route of allRoutes("en")) {
    targets.push({
      id: `${route.slug}-1440-light-en`,
      route,
      width: 1440,
      dark: false,
      locale: "en",
      role: route.role,
    });
  }
  for (const route of routes.filter((item) => item.keyPage)) {
    const expanded = expandRoute(route, "fa");
    targets.push({
      id: `${expanded.slug}-390-dark-fa`,
      route: expanded,
      width: 390,
      dark: true,
      locale: "fa",
      role: expanded.role,
    });
  }

  const browser = await launchBrowser();
  const results: A11yResult[] = [];
  const seenPages = new Set<string>();

  const uniqueTargets = targets.filter((target) => {
    const pageKey = `${target.route.href}|${target.width}|${target.dark ? "dark" : "light"}`;
    if (seenPages.has(pageKey)) return false;
    seenPages.add(pageKey);
    return true;
  });
  await runPool(uniqueTargets, 4, async (target) => {
    const context = await contextFor(browser, {
      width: target.width,
      locale: target.locale === "fa" ? "fa-IR" : "en-US",
      dark: target.dark,
      role: target.role,
    });
    const page = await context.newPage();
    try {
      const response = await page.goto(`${BASE}${target.route.href}`, { waitUntil: "domcontentloaded", timeout: 30000 });
      const status = response?.status() ?? 0;
      await page.locator("main h1").first().waitFor({ timeout: 6000 }).catch(() => undefined);
      await page.waitForTimeout(600);
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => {
        type AxeViolation = {
          id: string;
          impact: string | null;
          help: string;
          nodes: { target: string[]; html: string }[];
        };
        const axe = (window as unknown as {
          axe: {
            run: (
              context: Document,
              options: Record<string, unknown>,
            ) => Promise<{ violations: AxeViolation[] }>;
          };
        }).axe;
        const result = await axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
          },
        });
        return result.violations
          .filter((item) => item.impact === "serious" || item.impact === "critical")
          .map((item) => ({
            id: item.id,
            impact: item.impact ?? "unknown",
            help: item.help,
            nodes: item.nodes.length,
            sample: item.nodes.slice(0, 3).map((node) => `${node.target.join(" ")} :: ${node.html.replace(/\s+/g, " ").slice(0, 120)}`),
          }));
      });
      const result: A11yResult = {
        id: target.id,
        href: target.route.href,
        serious: violations,
        all: violations.length,
      };
      if (status !== 200) result.error = `status=${status}`;
      if (violations.length > 0 || status !== 200) {
        console.log(
          `FAIL ${target.id.padEnd(44)} ${target.route.href} — ${status !== 200 ? `status=${status} ` : ""}${violations
            .map((item) => `${item.id}(${item.impact},${item.nodes})`)
            .join(", ")}`,
        );
      } else {
        console.log(`ok   ${target.id.padEnd(44)} ${target.route.href}`);
      }
      results.push(result);
    } catch (error) {
      console.log(`FAIL ${target.id.padEnd(44)} ${target.route.href} — ${String(error).slice(0, 120)}`);
      results.push({
        id: target.id,
        href: target.route.href,
        serious: [],
        all: 0,
        error: String(error).slice(0, 200),
      });
    }
    await page.close();
  });

  await writeFile(".cache/qa/a11y.json", JSON.stringify(results, null, 2), "utf8");
  const failures = results.filter((result) => result.error || result.serious.length > 0);
  console.log(`\nA11y: ${results.length - failures.length}/${results.length} clean (serious/critical = 0)`);
  await browser.close();
  if (failures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
