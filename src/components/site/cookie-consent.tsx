"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Cookie, X } from "lucide-react";

const STORAGE_KEY = "karvan-cookie-consent";
const CONSENT_EVENT = "karvan:consent-change";

interface Consent {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
}

/**
 * The snapshot is the raw stored string, not a parsed object: React compares
 * snapshots with Object.is, and a fresh object per call loops until React error
 * #185 (L-046). Parse the string in useMemo instead.
 */
function readConsentRaw(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

function subscribeConsent(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(CONSENT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CONSENT_EVENT, callback);
  };
}

/**
 * Granular cookie consent (brief §7.6) with privacy-first defaults: before a
 * decision, analytics and marketing are both off. The decision is stored, so the
 * banner does not nag; "Customise" exposes the individual switches.
 */
export function CookieConsent() {
  const t = useTranslations("cookies");
  const [customising, setCustomising] = React.useState(false);
  const [analytics, setAnalytics] = React.useState(false);
  const [marketing, setMarketing] = React.useState(false);
  // The stored decision is external state: read it through useSyncExternalStore
  // so there is no setState-in-effect and no hydration mismatch.
  const consentRaw = React.useSyncExternalStore(subscribeConsent, readConsentRaw, () => null);
  const consent = React.useMemo<Consent | null>(() => {
    if (!consentRaw) return null;
    try {
      return JSON.parse(consentRaw) as Consent;
    } catch {
      return null;
    }
  }, [consentRaw]);

  function save(next: Omit<Consent, "essential" | "decidedAt">) {
    const record: Consent = {
      essential: true,
      ...next,
      decidedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }

  if (consent) return null;

  return (
    <div
      role="dialog"
      aria-label={t("title")}
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl rounded-[var(--radius-card)] border border-border bg-popover p-4 shadow-xl sm:inset-x-4 sm:bottom-4"
    >
      <div className="flex items-start gap-3">
        <Cookie className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="flex-1">
          <p className="font-display text-lg">{t("title")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("body")}</p>

          {customising ? (
            <div className="mt-3 space-y-2">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>{t("essential")}</span>
                <input type="checkbox" checked disabled className="size-4" />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>{t("analytics")}</span>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(event) => setAnalytics(event.target.checked)}
                  className="size-4 accent-[var(--primary)]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>{t("marketing")}</span>
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(event) => setMarketing(event.target.checked)}
                  className="size-4 accent-[var(--primary)]"
                />
              </label>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => save({ analytics: true, marketing: true })}
              className="rounded-[var(--radius-control)] bg-primary px-4 py-2 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
            >
              {t("acceptAll")}
            </button>
            <button
              type="button"
              onClick={() => save({ analytics: false, marketing: false })}
              className="rounded-[var(--radius-control)] border border-border px-4 py-2 font-sans text-sm font-semibold hover:bg-muted"
            >
              {t("essentialOnly")}
            </button>
            {customising ? (
              <button
                type="button"
                onClick={() => save({ analytics, marketing })}
                className="rounded-[var(--radius-control)] border border-primary px-4 py-2 font-sans text-sm font-semibold text-primary hover:bg-primary-soft"
              >
                {t("save")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCustomising(true)}
                className="rounded-[var(--radius-control)] px-4 py-2 font-sans text-sm font-semibold text-muted-foreground hover:text-foreground"
              >
                {t("customise")}
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => save({ analytics: false, marketing: false })}
          aria-label={t("essentialOnly")}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export { STORAGE_KEY as COOKIE_CONSENT_KEY };
