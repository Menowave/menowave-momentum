import type { MetadataRoute } from "next";

/** Home Screen name (Suzi, Dec 20 2026): "Momentum" (Suzi picked it after seeing iPhone cut the long name). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Menopause Momentum by Menowave",
    short_name: "Momentum",
    start_url: "/today",
    display: "standalone",
    background_color: "#faf5f0",
    theme_color: "#faf5f0",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
