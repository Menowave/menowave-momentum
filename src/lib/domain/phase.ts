import { daysBetween, type LocalDate } from "./dates";

export const PHASE_LENGTH_DAYS = 60;
export const INACTIVITY_PROMPT_DAYS = 14;

/** Day number of the current focus (1-based, elapsed calendar days, not completed days). */
export function phaseDay(startedOn: LocalDate, today: LocalDate): number {
  return Math.max(1, daysBetween(startedOn, today) + 1);
}

export function phaseState(startedOn: LocalDate, today: LocalDate, lastCheckin: LocalDate | null) {
  const day = phaseDay(startedOn, today);
  const sinceLast = lastCheckin ? daysBetween(lastCheckin, today) : daysBetween(startedOn, today);
  return {
    day,
    displayDay: Math.min(day, PHASE_LENGTH_DAYS),
    reachedSixty: day > PHASE_LENGTH_DAYS - 1,
    inactive: sinceLast >= INACTIVITY_PROMPT_DAYS,
  };
}
