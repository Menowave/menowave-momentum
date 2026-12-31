/**
 * "Can't use hormone therapy?" (tester feedback, Dec 28 2026: a breast cancer survivor felt shut out).
 * Live Dec 30 2026 (Suzi: "do your best"). Wording checked against The Menopause Society 2023 nonhormone
 * therapy position statement, ACOG Clinical Consensus No. 2 (2021, urogenital symptoms after estrogen-dependent
 * breast cancer) and the FDA approvals of fezolinetant (2023) and elinzanetant (Oct 2025). Not reviewed by a
 * named clinician: never say or imply it was. No outcome claims; she's sent to her own care team.
 * Kill switch: env HORMONE_FREE_PAGE=off hides it.
 */
export const hormoneFreeOn = () => process.env.HORMONE_FREE_PAGE !== "off";

export const NO_HORMONES = {
  button: "Can't use hormone therapy?",
  title: "Can't use hormone therapy? You still have options.",
  intro:
    "Many women can't or choose not to use hormone therapy, including after breast cancer. That doesn't leave you stuck. There are non-hormone options to ask about, and small daily steps you can start in this app today.",
  askTitle: "Ask your care team about",
  ask: [
    "Non-hormone prescriptions for hot flashes and night sweats. Several exist, and your doctor can tell you which fit your health history and the medicines you already take.",
    "Cognitive behavioral therapy (CBT) or clinical hypnosis. Both are drug-free, can make hot flashes less bothersome, and CBT can help with sleep.",
    "Vaginal moisturizers and lubricants for dryness. Ask which are right for you, especially after cancer, and what to try if they aren't enough.",
  ],
  safety:
    "If you've had breast cancer or another hormone-sensitive condition, check with your oncology team before starting any new medicine or supplement, including herbal and \"natural\" ones.",
  appTitle: "Start in the app today",
  app: "Your Actions work without hormones. Small daily steps for sleep, stress and strength are a good place to begin.",
};
