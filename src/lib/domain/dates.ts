/** Local calendar dates as "YYYY-MM-DD" strings, computed in the user's IANA timezone. DST-safe. */
export type LocalDate = string;

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function localDate(at: Date, timeZone: string): LocalDate {
  const tz = isValidTimeZone(timeZone) ? timeZone : "America/New_York";
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function localHour(at: Date, timeZone: string): number {
  const tz = isValidTimeZone(timeZone) ? timeZone : "America/New_York";
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(at));
}

/** Pure calendar arithmetic on date strings (no timezone involved). */
export function addDays(d: LocalDate, n: number): LocalDate {
  const [y, m, day] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, day + n));
  return t.toISOString().slice(0, 10);
}

const toUtc = (d: LocalDate) => {
  const [y, m, day] = d.split("-").map(Number);
  return Date.UTC(y, m - 1, day);
};

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

/** Monday of the week containing d. */
export function weekStart(d: LocalDate): LocalDate {
  const [y, m, day] = d.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, day)).getUTCDay(); // 0 = Sunday
  return addDays(d, -((dow + 6) % 7));
}
