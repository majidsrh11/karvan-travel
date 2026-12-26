/**
 * Checkout state helpers that are safe to import from both server and client.
 *
 * `steps.ts` holds the zod contracts; this file holds the small pure helpers the
 * wizard needs to map a zod issue onto an inline form error. Kept separate so the
 * client component has no zod-error typing noise in its body.
 */
import type { ZodError } from "zod";

/**
 * Flattens zod issues into `{ "travelers.0.firstName": "firstNameRequired" }`
 * so each field can show its first problem without re-running the schema.
 */
export function errorsFromZod(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map((part) => String(part)).join(".") || "form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
