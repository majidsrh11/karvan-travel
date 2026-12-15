import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Karvan — Journeys, beautifully orchestrated";

/** Dynamic OG image (brief §2): route title + brand mark on the night band. */
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background:
            "linear-gradient(135deg, #0B1620 0%, #0B7A75 120%)",
          color: "#FBF8F3",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "#0B7A75",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 38,
              fontWeight: 700,
              color: "#FFFFFF",
            }}
          >
            K
          </div>
          <div style={{ fontSize: 40, letterSpacing: "-0.01em" }}>Karvan</div>
        </div>
        <div
          style={{
            fontSize: 76,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            maxWidth: 900,
          }}
        >
          Journeys, beautifully orchestrated.
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, opacity: 0.8 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#F2A33A" }} />
          <div>Karvan Journeys Ltd. · Since 2014</div>
        </div>
      </div>
    ),
    size,
  );
}
