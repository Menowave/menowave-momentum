import { addDays, type LocalDate } from "./dates";

export const STREAK_POLICY = {
  /** One complimentary freeze earned per this many consecutive check-in days. Pending founder approval. */
  freezeEveryDays: 7,
  /** Max freezes banked at once. */
  maxBankedFreezes: 1,
  milestones: [1, 7, 14, 30, 60],
};

export type StreakSummary = {
  current: number; // check-in days in the current run (frozen days are not counted as check-ins)
  longest: number;
  totalDays: number;
  checkedInToday: boolean;
  freezesBanked: number;
  frozenDays: LocalDate[]; // missed days covered by a freeze in the current run
  milestoneReached: number | null; // milestone hit exactly by the current streak today
};

/**
 * Streak = one eligible check-in per local calendar day. Opening the app is not a check-in.
 * A day that isn't over yet (today) never breaks the streak. A single missed day can be covered
 * by a banked freeze when freezes are enabled (Plus). Missing days never delete history.
 */
export function computeStreak(checkinDates: LocalDate[], today: LocalDate, opts: { freezes: boolean; saved?: LocalDate[] }): StreakSummary {
  const saved = new Set(opts.saved ?? []); // missed days she covered with a streak saver (Free and Plus)
  const days = [...new Set(checkinDates)].filter((d) => d <= today).sort();
  const set = new Set(days);
  const checkedInToday = set.has(today);

  // Walk forward through history so freezes are earned and spent in order.
  let run = 0;
  let longest = 0;
  let banked = 0;
  let sinceEarn = 0;
  let frozen: LocalDate[] = [];
  if (days.length) {
    let d = days[0];
    const end = checkedInToday ? today : addDays(today, -1);
    while (d <= end) {
      if (set.has(d)) {
        run += 1;
        sinceEarn += 1;
        if (opts.freezes && sinceEarn >= STREAK_POLICY.freezeEveryDays) {
          banked = Math.min(STREAK_POLICY.maxBankedFreezes, banked + 1);
          sinceEarn = 0;
        }
      } else if (saved.has(d)) {
        // Covered by a streak saver: doesn't count, doesn't break the run, doesn't spend a freeze.
        frozen.push(d);
      } else if (opts.freezes && banked > 0 && set.has(addDays(d, 1))) {
        // A single missed day, followed by a check-in: spend a freeze.
        banked -= 1;
        frozen.push(d);
      } else if (opts.freezes && banked > 0 && d === end && !checkedInToday) {
        // Yesterday was missed but today isn't over: hold the freeze tentatively.
        frozen.push(d);
        banked -= 1;
      } else {
        run = 0;
        sinceEarn = 0;
        frozen = [];
      }
      longest = Math.max(longest, run);
      d = addDays(d, 1);
    }
  }

  const milestoneReached = checkedInToday && STREAK_POLICY.milestones.includes(run) ? run : null;
  return { current: run, longest, totalDays: days.length, checkedInToday, freezesBanked: banked, frozenDays: frozen, milestoneReached };
}
