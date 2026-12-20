/**
 * Calm "you're in the right place" screens shown between quiz questions (after every 2).
 * Teach her what no one taught her: a headline and one short line (Suzi, Dec 20 2026). Plain education, no diagnosis, no promises.
 * DRAFT wording: needs the Menowave clinical review before launch.
 */
export type Breather = { eyebrow: string; title: string; body: string; cta: string; tone: "sea" | "mist" | "blush" };

export const BREATHERS: Breather[] = [
  {
    eyebrow: "Take a breath",
    title: "Not sure what's happening to your body? You're in the right place.",
    body: "You're not imagining it. And you're not alone.",
    cta: "That's me",
    tone: "sea",
  },
  {
    eyebrow: "You're not crazy",
    title: "Night sweats. Brain fog. Rage out of nowhere.",
    body: "Not the wrong blankets. Hormones. Now you know.",
    cta: "Tell me more",
    tone: "mist",
  },
  {
    eyebrow: "What no one told you",
    title: "Menopause is just one day.",
    // Suzi's favorite (Dec 20 2026): keep this message intact.
    body: "It's the day you've gone 12 months without a period. The years before are perimenopause, the years after are postmenopause. That can be 30+ years of your life. You deserve support for every one of them.",
    cta: "Mind blown. Next",
    tone: "blush",
  },
  {
    eyebrow: "Almost there",
    title: "No more pushing through.",
    body: "This is your Take Back Season.",
    cta: "I'm ready",
    tone: "sea",
  },
];

/** Index of the breather to show after finishing question number `answered` (1-based), or null. */
export function breatherAfter(answered: number, totalQuestions: number): number | null {
  if (answered % 2 !== 0 || answered >= totalQuestions) return null;
  const i = answered / 2 - 1;
  return i < BREATHERS.length ? i : null;
}
