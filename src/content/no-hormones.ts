/**
 * "Can't use hormone therapy?" (tester feedback, Dec 28 2026: a breast cancer survivor felt shut out).
 * DRAFT medical wording: stays off the live site (env HORMONE_FREE_PAGE=on turns it on) until
 * Tracy Collum or Mia Scott approves it. Basis to verify: The Menopause Society 2023 nonhormone therapy
 * position statement. No outcome claims; she's sent to her own care team for anything medical.
 */
export const hormoneFreeOn = () => process.env.HORMONE_FREE_PAGE === "on";

export const NO_HORMONES = {
  button: "Can't use hormone therapy?",
  title: "Can't use hormone therapy? You still have options.",
  intro:
    "Many women can't or choose not to use hormone therapy, including after breast cancer. That doesn't leave you stuck. There are non-hormone options to ask about, and small daily steps you can start in this app today.",
  askTitle: "Ask your care team about",
  ask: [
    "Non-hormone prescriptions for hot flashes and night sweats. Several exist, and your doctor can tell you which fit your health history.",
    "Cognitive behavioral therapy (CBT) for hot flashes and sleep. It's drug-free and can be done online.",
    "Vaginal moisturizers and lubricants for dryness. Ask which are right for you, especially after cancer.",
  ],
  safety:
    "If you've had breast cancer or another hormone-sensitive condition, check with your oncology team before starting any new medicine or supplement, including herbal and \"natural\" ones.",
  appTitle: "Start in the app today",
  app: "Your Actions work without hormones. Small daily steps for sleep, stress and strength are a good place to begin.",
  review: "Reviewed by: (pending, Tracy Collum, APRN-CNP or Mia Scott, NP, MSCP)",
};
