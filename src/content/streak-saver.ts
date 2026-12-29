import { addDays, daysBetween, type LocalDate } from "@/lib/domain/dates";

/**
 * Streak saver (Suzi, Dec 28 2026): after she misses a few days, Today offers one tiny thing to do right now.
 * One tap and the missed days stop breaking her streak. Free and Plus. Low impact first; she can swap.
 */
export const TINY_THINGS = [
  "Take 10 slow, deep breaths",
  "Stand up and stretch for 1 minute",
  "Walk around your home for 2 minutes",
  "Hold a plank for 30 seconds (knees down is fine)",
  "Do 10 air squats (holding a chair is fine)",
] as const;

export const SAVER_RULES = {
  /** Covers a gap of up to this many missed days. */
  maxMissedDays: 3,
  /** At most one saver in this many days. */
  everyDays: 7,
};

/**
 * The missed days a saver would cover right now, or null if none is offered.
 * Offered when her last check-in was before yesterday, 1-3 days in between are uncovered,
 * and she hasn't used a saver in the last 7 days.
 */
export function saverOffer(args: { lastCheckin: LocalDate | null; today: LocalDate; covered: LocalDate[]; saves: LocalDate[] }): LocalDate[] | null {
  const { lastCheckin, today, covered, saves } = args;
  if (!lastCheckin || lastCheckin >= today) return null;
  const recent = saves.filter((d) => daysBetween(d, today) < SAVER_RULES.everyDays);
  if (recent.length) return null;
  const gap = daysBetween(lastCheckin, today) - 1; // days strictly between her last check-in and today
  if (gap < 1 || gap > SAVER_RULES.maxMissedDays) return null;
  const skip = new Set([...covered, ...saves]);
  const missed = Array.from({ length: gap }, (_, i) => addDays(lastCheckin, i + 1)).filter((d) => !skip.has(d));
  return missed.length ? missed : null;
}
