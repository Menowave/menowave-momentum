import type { MetadataRoute } from "next";

/** Home Screen name (Suzi, Dec 20 2026): phones cut long names, so the icon label is "Momentum". */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Menopause Momentum by Menowave",
    short_name: "Momentum",
    start_url: "/today",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
