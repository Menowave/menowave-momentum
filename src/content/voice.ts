/**
 * Menowave's playful midlife voice (Suzi, Dec 20 2026): "if you know, you know" humor, a little edgy is
 * fine. No tired cliches (keys in the fridge, forgetting why you walked into a room, reading glasses
 * on your head). Keep it about HER. Lines rotate (Duolingo-style) so a joke is never the same twice
 * in a row.
 */
export const POOLS = {
  doneForToday: [
    "Huzzah! Make like a baby and head out.",
    "That's a wrap. Your hormones may be chaotic, but you? Consistent.",
    "Mic drop. Hot flash optional.",
    "All done! Now go do absolutely nothing, guilt-free.",
    "Showing up like it's your job. Except this one you actually like.",
    "Done and dusted. Go put your feet up, queen.",
    // Suzi-approved Dec 20 2026 (inspired by the group's "how has menopause changed you" thread).
    "Nobody hands out medals for midlife, so here's a tiny one from us. 🏅",
    "Some days you feel invisible, but we saw that, and it counts.",
    "Your hormones are chaos. You? On a roll. 🫡",
    "Done for today. Your memory may not remember it, but we will. 😉",
  ],
  actionDone: [
    "Boom. Another one in the bag. ✓",
    "Nailed it. Even your knees are impressed.",
    "Done! That's what we call momentum, baby.",
    "Yes ma'am! ✓",
    "Look at you go. Your mood swings could never.",
    "Checked off. Somewhere, a hormone just sighed in defeat.",
    "Some days your body feels like a stranger, and you just did something kind for her anyway.",
    "Midlife keeps rearranging the furniture, and you keep showing up anyway.",
    "Done! These actions are becoming more consistent than your night sweats. 😉",
    "That's one thing today that didn't make you sweat. 😂",
  ],
  backAfterGap: [
    "Back again! You're like a hot flash, but we actually want you here. 😂",
    "Welcome back! No guilt, no lecture. Life's been lifing. Let's go.",
    "There she is! We saved your seat.",
    "You came back. Honestly, that's the whole secret.",
    "Missed you! Your Take Back Target did too. It told us.",
  ],
  restDay: [
    "Rest day logged. Lying down officially counts as a hobby now.",
    "Rest is productive. We'll fight anyone who says otherwise.",
    "Rest day! Your couch called. It missed you.",
    "Recharging. Even superheroes take naps.",
  ],
} as const;

export type PoolKey = keyof typeof POOLS;

/**
 * Plain, warm celebrations (Suzi, Dec 20 2026): most days she sees one of these. The joke lines in
 * POOLS only show about once every few days, so they stay a treat.
 */
export const SIMPLE: Record<PoolKey, readonly string[]> = {
  doneForToday: [
    "Huzzah! Done for today. 🎉",
    "Done for today! Nice work.",
    "Celebrate! You did it today. 🎉",
    "That's a wrap for today. Well done.",
    "All done for today. We're proud of you. 💜",
    "Nice work today! See you tomorrow.",
  ],
  actionDone: ["Nice work! ✓", "Huzzah! ✓", "Done! 🎉", "Good job! ✓", "Celebrate! 🎉", "Way to go! ✓", "Yes! That's one done. ✓"],
  backAfterGap: ["Welcome back! Let's pick up right where you left off.", "So good to see you again. Let's go!", "Welcome back! We saved your seat."],
  restDay: ["Rest day logged. Enjoy it. 💜", "Rest is part of the plan. Enjoy it.", "Rest day! See you tomorrow."],
};

/** A joke shows roughly one day in three (Suzi: "maybe the jokes just once every few days"). */
export const JOKE_EVERY_DAYS = 3;

/** Fixed lines for streak milestones (each one only happens once). */
export const MILESTONES: Record<number, string> = {
  1: "First one done! Your future self just did a happy dance. Carefully. Mind the knees. 🎉",
  7: "7 days straight. That's more regular than your period's been all year. 🎉",
  14: "Two weeks! That's longer than most New Year's resolutions have ever lasted. 🎉",
  30: "30 days! You've officially outlasted every diet you tried in your 20s. 🎉",
  60: "60 days. You didn't just show up. You took it back. 👑",
};

export function milestoneCheer(milestone: number | null | undefined): string | null {
  if (!milestone) return null;
  return MILESTONES[milestone] ?? `${milestone} days of showing up. That's momentum. 🎉`;
}

const dayNumber = (localDate: string) => Math.floor(Date.parse(`${localDate}T00:00:00Z`) / 86_400_000);

/**
 * Server-side pick for once-a-day moments: steps through the pool one line per day, so tomorrow is
 * never the same line as today. `salt` offsets pools so they don't all move in lockstep.
 */
export function isJokeDay(localDate: string, salt = 0): boolean {
  return (((dayNumber(localDate) + salt) % JOKE_EVERY_DAYS) + JOKE_EVERY_DAYS) % JOKE_EVERY_DAYS === 0;
}

export function lineForDay(pool: PoolKey, localDate: string, salt = 0): string {
  const joke = isJokeDay(localDate, salt);
  const lines = joke ? POOLS[pool] : SIMPLE[pool];
  // Joke days advance through the joke pool one step per joke day, so jokes don't skip around.
  const n = joke ? Math.floor((dayNumber(localDate) + salt) / JOKE_EVERY_DAYS) : dayNumber(localDate) + salt;
  return lines[((n % lines.length) + lines.length) % lines.length];
}

/** Client-side pick for repeated moments: random, but never the line she saw last time. */
export function nextLine(pool: PoolKey, lastIndex: number | null, rand = Math.random, joke = false): { line: string; index: number } {
  const lines = joke ? POOLS[pool] : SIMPLE[pool];
  let i = Math.floor(rand() * lines.length);
  if (lines.length > 1 && i === lastIndex) i = (i + 1) % lines.length;
  return { line: lines[i], index: i };
}

/** Days away (since her last check-in) before we greet her with a "you're back" line. */
export const BACK_AFTER_DAYS = 3;
