/**
 * Mock-network behaviour for the demo (brief §3): a realistic delay on every
 * call, and a seeded error switch so the loading and error states can actually
 * be seen. Both are off by default in tests and on by default in the browser.
 */

/** Delay range the brief asks for. */
export const MIN_LATENCY_MS = 150;
export const MAX_LATENCY_MS = 600;

const ERROR_STORAGE_KEY = "karvan-demo-error-rate";
const ERROR_EVENT = "karvan:error-rate-change";

let forcedErrorRate: number | null = null;

function browser(): boolean {
  return typeof window !== "undefined";
}

/**
 * Probability (0–1) that a call should fail. Read from the Demo Navigator's
 * setting in localStorage, or forced for tests. 0 disables the toggle.
 */
export function getErrorRate(): number {
  if (forcedErrorRate !== null) return forcedErrorRate;
  if (!browser()) return 0;
  const stored = window.localStorage.getItem(ERROR_STORAGE_KEY);
  const parsed = stored === null ? Number.NaN : Number(stored);
  return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0;
}

/** Sets the error rate; `null` restores reading it from storage. */
export function setErrorRate(rate: number | null): void {
  if (rate === null) {
    forcedErrorRate = null;
    if (browser()) {
      window.localStorage.removeItem(ERROR_STORAGE_KEY);
      window.dispatchEvent(new Event(ERROR_EVENT));
    }
    return;
  }
  const clamped = Math.min(1, Math.max(0, rate));
  forcedErrorRate = clamped;
  if (browser()) {
    window.localStorage.setItem(ERROR_STORAGE_KEY, String(clamped));
    window.dispatchEvent(new Event(ERROR_EVENT));
  }
}

/** Subscribe to error-rate changes (used by the Demo Navigator slider). */
export function subscribeErrorRate(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(ERROR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ERROR_EVENT, callback);
  };
}

/** Random delay in [MIN_LATENCY_MS, MAX_LATENCY_MS]. */
export function randomLatency(random: () => number = Math.random): number {
  return Math.round(MIN_LATENCY_MS + random() * (MAX_LATENCY_MS - MIN_LATENCY_MS));
}

export class MockNetworkError extends Error {
  constructor(path: string) {
    super(`Simulated network error for ${path}`);
    this.name = "MockNetworkError";
  }
}

/**
 * Wraps every async method of an adapter so it passes through the simulated
 * network. Doing it once here keeps the adapter body free of delay/error noise
 * and guarantees no method is accidentally left instant.
 */
export function wrapAdapterWithNetwork<T extends object>(adapter: T): T {
  // Namespaces nest (admin.payments.list is three levels deep), so walk the
  // whole object. One level was not enough: the admin console's calls stayed
  // instant and ignored the error switch (caught by qa:states).
  function wrapObject(
    source: Record<string, unknown>,
    prefix: string,
    isRoot: boolean,
  ): Record<string, unknown> {
    const wrapped: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof value === "function") {
        // `resetDemoData` is a demo control, not a request: keep it instant.
        if (isRoot && key === "resetDemoData") {
          wrapped[key] = value;
          continue;
        }
        wrapped[key] = (...args: unknown[]) =>
          throughMockNetwork(path, () =>
            (value as (...inner: unknown[]) => unknown).apply(source, args),
          );
        continue;
      }
      if (value && typeof value === "object" && !Array.isArray(value)) {
        wrapped[key] = wrapObject(value as Record<string, unknown>, path, false);
        continue;
      }
      wrapped[key] = value;
    }
    return wrapped;
  }

  return wrapObject(adapter as Record<string, unknown>, "", true) as T;
}

/**
 * Runs `fn` behind the simulated network. Disabled when `KARVAN_MOCK_INSTANT`
 * is set (tests) so the suite stays fast, and skipped entirely on the server:
 * the build prerenders pages, and a random delay there is both pointless and
 * rejected by Cache Components as non-deterministic runtime data (learned the
 * hard way in Phase 3 — it failed `pnpm build`).
 */
export async function throughMockNetwork<T>(
  path: string,
  fn: () => T | Promise<T>,
  options: { instant?: boolean; random?: () => number } = {},
): Promise<T> {
  const onServer = typeof window === "undefined";
  const instant =
    options.instant ?? (onServer || process.env.KARVAN_MOCK_INSTANT === "1");
  const random = options.random ?? Math.random;

  if (!instant) {
    const latency = randomLatency(random);
    await new Promise((resolve) => setTimeout(resolve, latency));
    if (random() < getErrorRate()) {
      throw new MockNetworkError(path);
    }
  }

  return fn();
}
