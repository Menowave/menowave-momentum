/**
 * Menowave's playful midlife voice (Suzi approved Dec 20 2026). No tired cliches (keys in the fridge,
 * walking into a room and forgetting why). Keep it about HER.
 */
export const VOICE = {
  doneForToday: "Huzzah! Make like a baby and head out.",
  firstCheckin: "First one done! Your future self just did a happy dance. Carefully. Mind the knees. 🎉",
  sevenDays: "7 days straight. That's more regular than your period's been all year. 🎉",
  backAfterGap: "You're back! Like a stubborn hot flash, you keep coming back. Except we're thrilled about it.",
  restDay: "Rest day logged. Lying down officially counts as a hobby now.",
} as const;

export function milestoneCheer(milestone: number | null | undefined): string | null {
  if (!milestone) return null;
  if (milestone === 1) return VOICE.firstCheckin;
  if (milestone === 7) return VOICE.sevenDays;
  return `${milestone} days of showing up. That's momentum. 🎉`;
}

/** Days away (since her last check-in) before we greet her with the "you're back" line. */
export const BACK_AFTER_DAYS = 3;
