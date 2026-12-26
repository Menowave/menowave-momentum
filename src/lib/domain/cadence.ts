import type { Frequency } from "@/content/focuses";
import { weekStart, type LocalDate } from "./dates";

export type ActionProgress = {
  doneToday: boolean;
  doneThisWeek: number;
  targetThisWeek: number; // 7 for daily
  label: string; // "3 of 7 this week" or "1 of 2 this week"
  weeklyGoalMet: boolean;
};

export function actionProgress(freq: Frequency, logDates: LocalDate[], today: LocalDate): ActionProgress {
  const ws = weekStart(today);
  const thisWeek = new Set(logDates.filter((d) => d >= ws && d <= today));
  const target = freq.type === "daily" ? 7 : Math.max(1, Math.min(7, freq.timesPerWeek));
  const done = thisWeek.size;
  return {
    doneToday: thisWeek.has(today),
    doneThisWeek: done,
    targetThisWeek: target,
    label: freq.type === "daily" ? `${done} of 7 days this week` : `${done} of ${target} this week`,
    weeklyGoalMet: done >= target,
  };
}

export function frequencyText(freq: Frequency): string {
  if (freq.type === "daily") return "Every day";
  return freq.timesPerWeek === 1 ? "Once a week" : `${freq.timesPerWeek} days a week`;
}

export function parseFrequency(type: unknown, times: unknown): Frequency | null {
  if (type === "daily") return { type: "daily" };
  if (type === "weekly") {
    const n = Number(times);
    if (Number.isInteger(n) && n >= 1 && n <= 7) return { type: "weekly", timesPerWeek: n };
  }
  return null;
}

/**
 * Which days of this week she can tap on My Momentum (Suzi, Dec 26 2026): today and every earlier day of the
 * current week, even before the Action was added (Plus Actions arrive mid-week). Never a future day, never last week.
 * Streaks are recomputed from history on every read, so filling in or undoing a day keeps them correct.
 */
export function canMarkDay(date: LocalDate, today: LocalDate): boolean {
  return date <= today && date >= weekStart(today);
}
