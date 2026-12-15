import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Karvan — Journeys, beautifully orchestrated",
    short_name: "Karvan",
    description:
      "A complete bilingual booking template for travel agencies and tour operators.",
    start_url: "/",
    display: "standalone",
    background_color: "#FBF8F3",
    theme_color: "#0B7A75",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
