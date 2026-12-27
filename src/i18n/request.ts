import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

/** Deep-merges message files; later objects win on conflicts. */
function mergeMessages(
  base: Record<string, unknown>,
  extra: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const current = out[key];
    if (
      current &&
      typeof current === "object" &&
      !Array.isArray(current) &&
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      out[key] = mergeMessages(
        current as Record<string, unknown>,
        value as Record<string, unknown>,
      );
    } else {
      out[key] = value;
    }
  }
  return out;
}

/**
 * Messages are split per feature so no file grows unmanageable:
 * `messages/<locale>.json` is the core, `messages/<locale>.<area>.json` adds a
 * namespace. Adding a language means adding the same set of files.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const core = (await import(`../../messages/${locale}.json`)).default as Record<
    string,
    unknown
  >;
  const shell = (await import(`../../messages/${locale}.shell.json`)).default as Record<
    string,
    unknown
  >;
  const pages = (await import(`../../messages/${locale}.pages.json`)).default as Record<
    string,
    unknown
  >;
  const home = (await import(`../../messages/${locale}.home.json`)).default as Record<
    string,
    unknown
  >;
  const checkout = (await import(`../../messages/${locale}.checkout.json`)).default as Record<
    string,
    unknown
  >;
  const auth = (await import(`../../messages/${locale}.auth.json`)).default as Record<
    string,
    unknown
  >;
  const system = (await import(`../../messages/${locale}.system.json`)).default as Record<
    string,
    unknown
  >;
  const forms = (await import(`../../messages/${locale}.forms.json`)).default as Record<
    string,
    unknown
  >;
  const account = (await import(`../../messages/${locale}.account.json`)).default as Record<
    string,
    unknown
  >;
  const admin = (await import(`../../messages/${locale}.admin.json`)).default as Record<
    string,
    unknown
  >;

  return {
    locale,
    messages: [core, shell, pages, home, checkout, auth, system, forms, account, admin].reduce(
      (merged, next) => mergeMessages(merged, next),
      {} as Record<string, unknown>,
    ),
  };
});
