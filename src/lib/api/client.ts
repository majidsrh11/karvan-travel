/**
 * The single place the app picks its data adapter. Components import `api`
 * and never know whether it is mock or HTTP.
 *
 * The mock adapter is **not** imported statically: it carries the seeded
 * database (`@faker-js/faker` and every seed builder, ~205 KB gz). On the
 * client a method call goes through the simulated network and posts to
 * `/api/data/<method>` where the adapter runs on the server (D-038). On the
 * server (prerender and route handlers) it is imported once and called
 * directly, instant as before.
 */
import type { KarvanApi } from "./types";
import { httpAdapter } from "./http-adapter";
import { throughMockNetwork } from "./mock-network";

const useHttp = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL);

const UNDEFINED = "__KARVAN_UNDEF__";

type ApiFunction = (...args: unknown[]) => unknown;

function encodeUndefined(value: unknown): unknown {
  if (value === undefined) return UNDEFINED;
  if (Array.isArray(value)) return value.map(encodeUndefined);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) out[key] = encodeUndefined(inner);
    return out;
  }
  return value;
}

function resolve(root: unknown, path: string[]): { target: unknown; fn: ApiFunction } | null {
  let target: unknown = root;
  let current: unknown = root;
  for (const key of path) {
    if (current === null || (typeof current !== "object" && typeof current !== "function")) {
      return null;
    }
    target = current;
    current = (current as Record<string, unknown>)[key];
  }
  if (typeof current !== "function") return null;
  return { target, fn: current as ApiFunction };
}

async function callOnServer(path: string[], args: unknown[]): Promise<unknown> {
  const { mockAdapter } = await import("./mock-adapter");
  const resolved = resolve(mockAdapter, path);
  if (!resolved) throw new Error(`Unknown API method: ${path.join(".")}`);
  return resolved.fn.apply(resolved.target, args);
}

async function callThroughGateway(path: string[], args: unknown[]): Promise<unknown> {
  const request = async () => {
    const response = await fetch(`/api/data/${path.join("/")}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ args: encodeUndefined(args) }),
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as
      | { result?: unknown; error?: string }
      | null;
    if (!response.ok) {
      throw new Error(payload?.error ?? `Karvan API ${response.status} for ${path.join(".")}`);
    }
    return payload?.result;
  };

  // `resetDemoData` is a demo control, not a request: keep it instant.
  if (path.length === 1 && path[0] === "resetDemoData") return request();
  const joined = path.join(".");
  return throughMockNetwork(joined, request);
}

async function invoke(path: string[], args: unknown[]): Promise<unknown> {
  if (typeof window === "undefined") return callOnServer(path, args);
  return callThroughGateway(path, args);
}

function createProxy(path: string[]): unknown {
  const callable = (...args: unknown[]) => invoke(path, args);
  return new Proxy(callable, {
    get(_target, property) {
      if (typeof property !== "string") return undefined;
      // Never act as a thenable, so returning a namespace cannot be awaited.
      if (property === "then") return undefined;
      return createProxy([...path, property]);
    },
  });
}

const mockClientApi = createProxy([]) as KarvanApi;

/**
 * The mock adapter is already wrapped in the simulated network, so callers get
 * the 150–600ms delay and the seeded error toggle described in the brief (§3).
 */
export const api: KarvanApi = useHttp ? httpAdapter : mockClientApi;

export type { KarvanApi } from "./types";
