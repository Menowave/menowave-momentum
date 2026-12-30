/**
 * Calm "you're in the right place" screens shown between quiz questions (after every 2).
 * Teach her what no one taught her (Suzi, Dec 20 2026). Plain education, no diagnosis, no promises.
 * Jen's rules: warm full sentences (no choppy fragments), real moments over symptom lists, "we" = Menowave.
 * DRAFT wording: needs the Menowave clinical review before launch.
 */
export type Breather = { eyebrow: string; title: string; body: string; cta: string; tone: "sea" | "mist" | "blush"; altTitle?: { unlessSelected: string; title: string } };

export const BREATHERS: Breather[] = [
  {
    eyebrow: "Take a breath",
    title: "Not sure what's happening to your body? You're in the right place.",
    // Jen, change request #1 (Dec 20 2026).
    body: "Maybe you're doing everything that used to work and your body just isn't responding, or you've caught yourself looking at old photos and missing the woman in them.",
    cta: "That's me",
    tone: "sea",
  },
  {
    // Jen, change request #3 (Dec 20 2026). "Crazy" can feel dismissive.
    eyebrow: "You're not imagining this",
    title: "Up at 3 a.m. soaked in sweat, then snapping at the people you love by lunch?",
    // Dec 30 2026 (Suzi approved): don't tell her she's soaked in sweat unless she picked night sweats,
    // and no "It's your hormones" (sounds like a diagnosis). Gray line is Jen's.
    altTitle: { unlessSelected: "sleep.night-sweats", title: "Awake at 3 a.m. again, and running on empty by lunch?" },
    body: "Hormones can play a big part in this, and once you understand what's happening, you can start doing something about it.",
    cta: "Tell me more",
    tone: "mist",
  },
  {
    eyebrow: "What no one told you",
    title: "Menopause is just one day.",
    // Suzi's favorite (Dec 20 2026): keep the headline. Paragraph + button from Jen, change request #4.
    // Trimmed so the button fits on an iPhone, same message (Suzi, Dec 20 2026).
    body: "Technically, menopause is the day you reach 12 months without a period. Perimenopause is when things start to change leading up to it and postmenopause is everything after, which combined can add up to 30 years or more. That's far too long to push through on your own, and it's why we built this.",
    cta: "I had no idea, keep going",
    tone: "blush",
  },
  {
    eyebrow: "Almost there",
    title: "You've pushed through on your own long enough.",
    body: "Let's find the one thing to take back first, and start there this week.",
    cta: "I'm ready",
    tone: "sea",
  },
];

/** The breather as she should see it, given her answers so far. */
export function breatherFor(b: Breather, selected: (id: string) => boolean): Breather {
  return b.altTitle && !selected(b.altTitle.unlessSelected) ? { ...b, title: b.altTitle.title } : b;
}

/** Index of the breather to show after finishing question number `answered` (1-based), or null. */
export function breatherAfter(answered: number, totalQuestions: number): number | null {
  if (answered % 2 !== 0 || answered >= totalQuestions) return null;
  const i = answered / 2 - 1;
  return i < BREATHERS.length ? i : null;
}
