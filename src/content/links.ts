/** Public community pages (Suzi, Dec 20 2026). Visiting never grants access: Club/MEC Plus is verified by hand. */
export const COMMUNITY = {
  club: { name: "The Club by Menowave", url: "https://www.skool.com/menowave/about" },
  // Suzi's free chat calendar (menowave.org/calendar forwards here). Jan 1 2027: the booking page says 30 min.
  chat: { name: "Free chat with Menowave", url: "https://sites.menowave.org/womens-support-chat-calendar" },
  mec: { name: "Menopause Empowerment Circle (MEC)", url: "https://www.skool.com/menopause-empowerment-circle/about" },
} as const;

/** Official Menowave address (Suzi, Dec 20 2026): support contact and founder notices. */
export const SUPPORT_EMAIL = "info@menowave.org";

/**
 * Legal documents. They open INSIDE the app (/legal/...) with a "Back to the app" button, because in
 * Messenger's and Gmail's in-app browsers an outside page left testers stranded (Jen, Dec 23 2026).
 * The text is the same Google Drive file menowave.org/privacy etc. show. If Suzi replaces a file
 * (new link) rather than editing it, update its id here.
 */
export const LEGAL_DOCS = {
  privacy: { title: "Privacy Policy", web: "https://menowave.org/privacy", drive: "13GkEENTkyF0WKdpomKZVK9fZW2fTlAdN" },
  terms: { title: "Terms", web: "https://menowave.org/terms", drive: "128oKvw0zIQUQlWkovUhXOA6Y0Sn7n5LL" },
  "health-notice": { title: "Consumer Health Data Privacy Notice", web: "https://menowave.org/consumer-health-data-privacy", drive: "1GmipptrwFF2mKuuM3ss0huOgp7HNtpaD" },
} as const;
export type LegalDoc = keyof typeof LEGAL_DOCS;

/** ?back=1 tells the page she came from inside the app, so "Back to the app" returns her right there. */
export const LEGAL = {
  privacy: "/legal/privacy?back=1",
  terms: "/legal/terms?back=1",
  healthNotice: "/legal/health-notice?back=1",
} as const;

/** Bump this whenever the Health Data Notice changes, so we know which version she agreed to. */
export const HEALTH_CONSENT_VERSION = "health-notice-2026-12-21";

/** Paid Plus doesn't stop by itself when Club/MEC access is turned on (Jan 1 2027). */
export const DOUBLE_PAY_NOTE = "Already paying for Plus? Once your included Plus is on, cancel your paid Plus in Account so you don't pay twice.";
