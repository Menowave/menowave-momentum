import { describe, expect, it } from "vitest";
import { QUIZ_V1, QUIZ_V2 } from "@/content/quiz";
import { needsSafetyResources, rankResponses, sanitizeResponses } from "@/lib/domain/scoring";

const ids = (key: string, n: number, quiz = QUIZ_V2) => quiz.categories.find((c) => c.key === key)!.items.slice(0, n).map((i) => i.id);

describe("rankResponses", () => {
  it("scores selected / category item count, rounded", () => {
    const r = rankResponses(QUIZ_V2, { sleep: { status: "answered", selected: ids("sleep", 2) } });
    expect(r).toEqual([{ focus: "sleep", score: 33, selected: ids("sleep", 2) }]);
  });

  it("uses each version's own denominator", () => {
    const v1 = rankResponses(QUIZ_V1, { fitness: { status: "answered", selected: ids("fitness", 5, QUIZ_V1) } });
    const v2 = rankResponses(QUIZ_V2, { fitness: { status: "answered", selected: ids("fitness", 5) } });
    expect(v1[0].score).toBe(50); // 5/10
    expect(v2[0].score).toBe(71); // 5/7
  });

  it("excludes zero, none, N/A, prefer-not and unanswered categories", () => {
    const r = rankResponses(QUIZ_V2, {
      fitness: { status: "answered", selected: [] },
      nervous: { status: "none" },
      sleep: { status: "not_applicable" },
      mindset: { status: "prefer_not" },
      nutrition: { status: "not_answered" },
    });
    expect(r).toEqual([]);
  });

  it("breaks ties by legacy category order and caps at 3", () => {
    const r = rankResponses(QUIZ_V2, {
      finances: { status: "answered", selected: ids("finances", 3) }, // 3/6 = 50
      emotional: { status: "answered", selected: ids("emotional", 3) }, // 50
      nervous: { status: "answered", selected: ids("nervous", 3) }, // 50
      mindset: { status: "answered", selected: ids("mindset", 3) }, // 50
    });
    expect(r.map((x) => x.focus)).toEqual(["nervous", "mindset", "emotional"]);
  });

  it("returns fewer than 3 when fewer categories apply and never invents results", () => {
    const r = rankResponses(QUIZ_V2, { hormones: { status: "answered", selected: ids("hormones", 1) } });
    expect(r).toHaveLength(1);
  });

  it("ignores unknown or duplicate item ids", () => {
    const r = rankResponses(QUIZ_V2, { sleep: { status: "answered", selected: ["sleep.night-sweats", "sleep.night-sweats", "hack"] } });
    expect(r[0].selected).toEqual(["sleep.night-sweats"]);
    expect(r[0].score).toBe(17);
  });

  it("higher share ranks first", () => {
    const r = rankResponses(QUIZ_V2, {
      fitness: { status: "answered", selected: ids("fitness", 1) },
      finances: { status: "answered", selected: ids("finances", 6) },
    });
    expect(r.map((x) => x.focus)).toEqual(["finances", "fitness"]);
  });
});

describe("sanitizeResponses", () => {
  it("drops junk from untrusted input and keeps statuses", () => {
    const s = sanitizeResponses(QUIZ_V2, {
      sleep: { status: "answered", selected: ["sleep.night-sweats", 5, "x"] },
      nervous: { status: "prefer_not" },
      evil: { status: "answered", selected: ["a"] },
      fitness: { status: "answered", selected: [] },
    });
    expect(s).toEqual({ sleep: { status: "answered", selected: ["sleep.night-sweats"] }, nervous: { status: "prefer_not" }, fitness: { status: "not_answered" } });
  });
  it("handles non-objects", () => {
    expect(sanitizeResponses(QUIZ_V2, null)).toEqual({});
    expect(sanitizeResponses(QUIZ_V2, "x")).toEqual({});
  });
});

describe("quiz config", () => {
  it("has unique stable ids in every version", () => {
    for (const q of [QUIZ_V1, QUIZ_V2]) {
      const all = q.categories.flatMap((c) => c.items.map((i) => i.id));
      expect(new Set(all).size).toBe(all.length);
      expect(q.categories).toHaveLength(9);
    }
  });
  it("keeps legacy item counts", () => {
    expect(QUIZ_V1.categories.map((c) => c.items.length)).toEqual([10, 10, 7, 10, 10, 10, 10, 10, 6]);
  });
  it("flags low or hopeless mood for safety resources", () => {
    expect(needsSafetyResources({ emotional: { status: "answered", selected: ["emotional.low-or-hopeless-mood"] } })).toBe(true);
    expect(needsSafetyResources({ emotional: { status: "answered", selected: ["emotional.anxiety"] } })).toBe(false);
  });
});
