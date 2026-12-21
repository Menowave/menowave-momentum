/** Public community pages (Suzi, Dec 20 2026). Visiting never grants access: Club/MEC Plus is verified by hand. */
export const COMMUNITY = {
  club: { name: "The Club by Menowave", url: "https://www.skool.com/menowave/about" },
  mec: { name: "Menopause Empowerment Circle (MEC)", url: "https://www.skool.com/menopause-empowerment-circle/about" },
} as const;

/** Official Menowave address (Suzi, Dec 20 2026): support contact and founder notices. */
export const SUPPORT_EMAIL = "info@menowave.org";

/** Menowave's live Privacy Policy and Terms (Jen's edited versions, on menowave.org; Suzi, Dec 20 2026). */
export const LEGAL = {
  privacy: "https://menowave.org/privacy",
  terms: "https://menowave.org/terms",
  // TODO(Suzi): swap in the Consumer Health Data Privacy Notice URL once it's live (points to the Privacy Policy until then).
  healthNotice: "https://menowave.org/privacy",
} as const;

/** Bump this whenever the Health Data Notice changes, so we know which version she agreed to. */
export const HEALTH_CONSENT_VERSION = "health-notice-2026-12-21";
