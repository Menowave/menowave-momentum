import type { MetadataRoute } from "next";

/** Home Screen name (Suzi, Dec 20 2026): "Menopause Momentum" (iPhone may shorten it under the icon). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Menopause Momentum by Menowave",
    short_name: "Menopause Momentum",
    start_url: "/today",
    display: "standalone",
    background_color: "#faf5f0",
    theme_color: "#faf5f0",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
