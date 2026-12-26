import { describe, expect, it } from "vitest";
import { canMarkDay } from "@/lib/domain/cadence";
import { computeStreak } from "@/lib/domain/streak";

// Sat Dec 26 2026; the week starts Mon Dec 21.
const today = "2026-12-26";

describe("which My Momentum days she can tap", () => {
  it("today and every earlier day this week", () => {
    expect(canMarkDay(today, today)).toBe(true);
    expect(canMarkDay("2026-12-21", today)).toBe(true);
  });
  it("never a future day or last week", () => {
    expect(canMarkDay("2026-12-27", today)).toBe(false);
    expect(canMarkDay("2026-12-20", today)).toBe(false);
  });
});

describe("streaks after filling in or undoing a day", () => {
  it("filling in a missed day rejoins the run; undoing it splits it again", () => {
    const gap = ["2026-12-22", "2026-12-23", "2026-12-25", "2026-12-26"];
    expect(computeStreak(gap, today, { freezes: false }).current).toBe(2);
    expect(computeStreak([...gap, "2026-12-24"], today, { freezes: false }).current).toBe(5);
    expect(computeStreak(gap, today, { freezes: false }).longest).toBe(2);
  });
  it("a freeze earned on day 7 still covers a later single miss after a backfill", () => {
    const run = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-22", "2026-12-23"];
    const s = computeStreak(run, "2026-12-23", { freezes: true });
    expect(s.frozenDays).toEqual(["2026-12-21"]);
    expect(computeStreak([...run, "2026-12-21"], "2026-12-23", { freezes: true }).frozenDays).toEqual([]);
  });
});
