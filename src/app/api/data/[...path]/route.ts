/**
 * Mock data gateway. The browser `api` client posts `{ path, args }` here and
 * the seeded mock adapter runs on the server, so `@faker-js/faker`, the seed
 * builders and the admin builders never ship in the client bundle (D-038).
 *
 * Latency and the demo error switch are applied on the client (mock-network),
 * exactly as before; this route executes the adapter itself.
 */
import { mockAdapter } from "@/lib/api/mock-adapter";

const UNDEFINED = "__KARVAN_UNDEF__";

function revive(value: unknown): unknown {
  if (typeof value === "string") return value === UNDEFINED ? undefined : value;
  if (Array.isArray(value)) return value.map(revive);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) out[key] = revive(inner);
    return out;
  }
  return value;
}

type Resolved = { target: unknown; fn: (...args: unknown[]) => unknown } | null;

function resolve(root: unknown, path: string[]): Resolved {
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
  return { target, fn: current as (...args: unknown[]) => unknown };
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const key = path.join(".");
  const resolved = resolve(mockAdapter, path);
  if (!resolved) {
    return Response.json({ error: `Unknown API method: ${key}` }, { status: 404 });
  }

  let args: unknown[] = [];
  try {
    const body = (await request.json()) as { args?: unknown };
    if (Array.isArray(body.args)) args = revive(body.args) as unknown[];
  } catch {
    // Empty body: call without arguments.
  }

  try {
    const result = await resolved.fn.apply(resolved.target, args);
    return Response.json({ result: result === undefined ? null : result });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
