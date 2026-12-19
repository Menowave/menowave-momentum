import { describe, expect, it } from "vitest";
import { computeStreak } from "@/lib/domain/streak";
import { addDays, localDate, weekStart, daysBetween } from "@/lib/domain/dates";
import { actionProgress } from "@/lib/domain/cadence";
import { phaseState } from "@/lib/domain/phase";

const run = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDays(start, i));

describe("computeStreak", () => {
  it("counts consecutive check-in days", () => {
    const s = computeStreak(run("2026-12-01", 5), "2026-12-05", { freezes: false });
    expect(s).toMatchObject({ current: 5, longest: 5, checkedInToday: true });
  });
  it("does not break before today is over", () => {
    const s = computeStreak(run("2026-12-01", 4), "2026-12-05", { freezes: false });
    expect(s).toMatchObject({ current: 4, checkedInToday: false });
  });
  it("breaks after a full missed day without freezes, but keeps longest", () => {
    const s = computeStreak([...run("2026-12-01", 4), "2026-12-06"], "2026-12-06", { freezes: false });
    expect(s).toMatchObject({ current: 1, longest: 4, totalDays: 5 });
  });
  it("a banked freeze covers one missed day after a 7-day run", () => {
    const s = computeStreak([...run("2026-12-01", 7), "2026-12-09"], "2026-12-09", { freezes: true });
    expect(s.current).toBe(8);
    expect(s.frozenDays).toEqual(["2026-12-08"]);
    expect(s.freezesBanked).toBe(0);
  });
  it("no freeze before 7 days", () => {
    const s = computeStreak([...run("2026-12-01", 6), "2026-12-08"], "2026-12-08", { freezes: true });
    expect(s.current).toBe(1);
  });
  it("freeze never covers two missed days", () => {
    const s = computeStreak([...run("2026-12-01", 7), "2026-12-10"], "2026-12-10", { freezes: true });
    expect(s.current).toBe(1);
  });
  it("holds a freeze for yesterday while today is still open", () => {
    const s = computeStreak(run("2026-12-01", 7), "2026-12-09", { freezes: true });
    expect(s.current).toBe(7);
    expect(s.frozenDays).toEqual(["2026-12-08"]);
  });
  it("ignores duplicate and future dates", () => {
    const s = computeStreak(["2026-12-01", "2026-12-01", "2026-12-02", "2026-12-30"], "2026-12-02", { freezes: false });
    expect(s).toMatchObject({ current: 2, totalDays: 2 });
  });
  it("reports milestones only on the day they're reached", () => {
    expect(computeStreak(["2026-12-01"], "2026-12-01", { freezes: false }).milestoneReached).toBe(1);
    expect(computeStreak(run("2026-12-01", 7), "2026-12-07", { freezes: false }).milestoneReached).toBe(7);
    expect(computeStreak(run("2026-12-01", 8), "2026-12-08", { freezes: false }).milestoneReached).toBeNull();
  });
  it("empty history", () => {
    expect(computeStreak([], "2026-12-01", { freezes: true })).toMatchObject({ current: 0, longest: 0 });
  });
});

describe("dates", () => {
  it("uses the user's timezone for the local day", () => {
    const at = new Date("2026-12-20T03:30:00Z");
    expect(localDate(at, "America/Los_Angeles")).toBe("2026-12-19");
    expect(localDate(at, "Europe/London")).toBe("2026-12-20");
  });
  it("survives daylight saving changes", () => {
    // US DST starts 2027-03-14. 23-hour day must still be one calendar day.
    expect(localDate(new Date("2027-03-14T06:30:00Z"), "America/New_York")).toBe("2027-03-14");
    expect(localDate(new Date("2027-03-15T03:59:00Z"), "America/New_York")).toBe("2027-03-14");
    expect(localDate(new Date("2027-03-15T04:01:00Z"), "America/New_York")).toBe("2027-03-15");
    expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
    expect(daysBetween("2026-11-01", "2026-11-02")).toBe(1);
  });
  it("falls back on an invalid timezone", () => {
    expect(localDate(new Date("2026-12-20T12:00:00Z"), "Not/AZone")).toBe("2026-12-20");
  });
  it("weeks start Monday", () => {
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // Sunday
    expect(weekStart("2026-12-21")).toBe("2026-12-21"); // Monday
  });
});

describe("actionProgress", () => {
  it("weekly counter counts distinct days this week only", () => {
    const p = actionProgress({ type: "weekly", timesPerWeek: 2 }, ["2026-12-13", "2026-12-15", "2026-12-16"], "2026-12-17");
    expect(p).toMatchObject({ doneThisWeek: 2, targetThisWeek: 2, weeklyGoalMet: true, doneToday: false });
  });
  it("daily", () => {
    const p = actionProgress({ type: "daily" }, ["2026-12-17"], "2026-12-17");
    expect(p).toMatchObject({ doneToday: true, label: "1 of 7 days this week" });
  });
});

describe("phaseState", () => {
  it("counts elapsed days, flags 60 days and 14-day inactivity", () => {
    expect(phaseState("2026-12-01", "2026-12-01", null)).toMatchObject({ day: 1, reachedSixty: false, inactive: false });
    expect(phaseState("2026-12-01", "2027-01-29", "2027-01-29")).toMatchObject({ day: 60, reachedSixty: true });
    expect(phaseState("2026-12-01", "2026-12-20", "2026-12-05")).toMatchObject({ inactive: true });
  });
});
