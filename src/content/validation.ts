/**
 * Calm "you're in the right place" screens shown between quiz questions (after every 2).
 * Teach her what no one taught her, in a few words. Plain education, no diagnosis, no promises.
 * DRAFT wording: needs the Menowave clinical review before launch.
 */
export type Breather = { eyebrow: string; title: string; body: string; tone: "sea" | "mist" | "blush" };

export const BREATHERS: Breather[] = [
  {
    eyebrow: "Take a breath",
    title: "If you're not sure what's happening to your body, you're in the right place.",
    body: "Perimenopause is the years before your periods stop. It often starts in your 40s, sometimes sooner, and can last several years. Most women are never told. If any of this sounds familiar, you're not imagining it.",
    tone: "sea",
  },
  {
    eyebrow: "You're not crazy",
    title: "Night sweats. Brain fog. Rage out of nowhere. Achy joints.",
    body: "Dozens of everyday symptoms can be linked to shifting hormones. Wrong blankets? Probably not. You're not falling apart. Your body is changing, and that can be understood.",
    tone: "mist",
  },
  {
    eyebrow: "What no one told you",
    title: "Menopause is just one day.",
    body: "It's the day you've gone 12 months without a period. The years before are perimenopause, and the years after are postmenopause. All together, that can be 30+ years of your life. You deserve support for every one of them.",
    tone: "blush",
  },
  {
    eyebrow: "Almost there",
    title: "No more pushing through.",
    body: "This is your Take Back Season. Take back your energy, your sleep, your body, your brain, your time, your life. One small Action at a time.",
    tone: "sea",
  },
];

/** Index of the breather to show after finishing question number `answered` (1-based), or null. */
export function breatherAfter(answered: number, totalQuestions: number): number | null {
  if (answered % 2 !== 0 || answered >= totalQuestions) return null;
  const i = answered / 2 - 1;
  return i < BREATHERS.length ? i : null;
}
