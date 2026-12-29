import { describe, expect, it } from "vitest";
import { saverOffer } from "@/content/streak-saver";
import { computeStreak } from "@/lib/domain/streak";

const today = "2026-12-29";

describe("streak saver", () => {
  it("offers to cover 1-3 missed days, not more, not when nothing was missed", () => {
    expect(saverOffer({ lastCheckin: "2026-12-26", today, covered: [], saves: [] })).toEqual(["2026-12-27", "2026-12-28"]);
    expect(saverOffer({ lastCheckin: "2026-12-28", today, covered: [], saves: [] })).toBeNull();
    expect(saverOffer({ lastCheckin: "2026-12-24", today, covered: [], saves: [] })).toBeNull(); // 4 missed
    expect(saverOffer({ lastCheckin: null, today, covered: [], saves: [] })).toBeNull();
  });
  it("skips days a Plus freeze already covers, and is once a week", () => {
    expect(saverOffer({ lastCheckin: "2026-12-26", today, covered: ["2026-12-27"], saves: [] })).toEqual(["2026-12-28"]);
    expect(saverOffer({ lastCheckin: "2026-12-26", today, covered: [], saves: ["2026-12-25"] })).toBeNull();
    expect(saverOffer({ lastCheckin: "2026-12-26", today, covered: [], saves: ["2026-12-20"] })).toEqual(["2026-12-27", "2026-12-28"]);
  });
  it("saved days keep the run going without counting as check-ins (Free too)", () => {
    const days = ["2026-12-24", "2026-12-25", "2026-12-26"];
    expect(computeStreak(days, today, { freezes: false }).current).toBe(0);
    const s = computeStreak(days, today, { freezes: false, saved: ["2026-12-27", "2026-12-28"] });
    expect(s.current).toBe(3);
    expect(s.frozenDays).toEqual(["2026-12-27", "2026-12-28"]);
    expect(computeStreak([...days, today], today, { freezes: false, saved: ["2026-12-27", "2026-12-28"] }).current).toBe(4);
  });
});
