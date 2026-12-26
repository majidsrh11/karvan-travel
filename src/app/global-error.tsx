"use client";

/**
 * Last-resort boundary (brief §8.17). Replaces the root layout, so it cannot use
 * next-intl's provider or the app's CSS variables — it ships its own inline styles.
 *
 * `html` and `body` must be rendered here because this file replaces the root
 * layout when the error happens above it. The id is derived deterministically from
 * `digest` or the message: no setState in an effect, no `Math.random()` or
 * `Date.now()` in render (the compiler lint and Cache Components both reject
 * those — L-022 / L-024).
 */
import { AlertTriangle, RotateCcw } from "lucide-react";

function referenceFor(error: Error & { digest?: string }): string {
  if (error.digest) return error.digest;
  let hash = 0x811c9dc5;
  for (let index = 0; index < error.message.length; index += 1) {
    hash ^= error.message.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `ERR-${hash.toString(36).toUpperCase().slice(0, 6).padStart(6, "0")}`;
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const reference = referenceFor(error);

  return (
    <html lang="en" dir="ltr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "#fbf8f3",
          color: "#0b1620",
        }}
      >
        <main style={{ maxWidth: 460, textAlign: "center" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 999,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 600,
              background: "rgba(178, 46, 46, 0.1)",
              color: "#b22e2e",
            }}
          >
            <AlertTriangle size={14} aria-hidden="true" />
            Error
          </span>
          <h1 style={{ fontSize: 32, margin: "16px 0 8px", fontWeight: 600 }}>
            We dropped the map
          </h1>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "#5b6670" }}>
            The page failed to load. Try again, and if it keeps happening, quote the reference
            below.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 24,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 44,
              padding: "0 20px",
              borderRadius: 10,
              border: 0,
              background: "#0d7a6f",
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Try again
          </button>
          <p style={{ marginTop: 20, fontSize: 12, color: "#5b6670" }}>
            Reference: <code style={{ fontFamily: "monospace" }}>{reference}</code>
          </p>
        </main>
      </body>
    </html>
  );
}
