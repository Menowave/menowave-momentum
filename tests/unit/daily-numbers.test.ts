import { describe, expect, it } from "vitest";
import { dailyNumbers, dailyNumbersText } from "@/lib/domain/daily-numbers";

const now = new Date("2027-01-02T15:00:00Z"); // Jan 2, 8am Boise -> reports Jan 1
const y = "2027-01-01T18:00:00Z";
const old = "2026-12-28T18:00:00Z";

describe("daily numbers", () => {
  const users = [
    { id: "a", email: "ann@example.com", created_at: y, app_metadata: { source: "ig" } },
    { id: "b", email: "bea@example.com", created_at: old, app_metadata: { source: "msg" } },
    { id: "t", email: "tess@example.com", created_at: y, app_metadata: { beta_invite: "x", source: "ig" } },
    { id: "s", email: "suzi+test9@gmail.com", created_at: y, app_metadata: { source: "ig" } },
  ];
  const leads = [
    { email: "ann@example.com", source: "ig", created_at: y },
    { email: "cara@example.com", source: "ig", created_at: y },
    { email: "tess@example.com", source: "ig", created_at: y },
    { email: "dee@example.com", source: null, created_at: old },
  ];
  const mem = [
    { user_id: "a", source: "stripe", status: "active", created_at: y, updated_at: y, cancel_at_period_end: false },
    { user_id: "b", source: "stripe", status: "canceled", created_at: old, updated_at: y, cancel_at_period_end: false },
    { user_id: "t", source: "stripe", status: "active", created_at: y, updated_at: y, cancel_at_period_end: false },
  ];
  const r = dailyNumbers(now, users, leads, mem);

  it("counts yesterday and totals per link, leaving out testers and test emails", () => {
    expect(r.day).toBe("2027-01-01");
    const ig = r.rows.find((x) => x.label === "Instagram")!;
    expect(ig.quiz).toEqual([2, 2]);
    expect(ig.signups).toEqual([1, 1]);
    expect(ig.paid).toEqual([1, 1]);
    const msg = r.rows.find((x) => x.label === "MSG Facebook group")!;
    expect(msg.cancels).toEqual([1, 1]);
    expect(r.total.quiz).toEqual([2, 3]);
  });

  it("never includes names or emails", () => {
    const { text } = dailyNumbersText(r);
    for (const e of ["ann", "bea", "cara", "dee", "tess", "suzi", "@"]) expect(text.toLowerCase()).not.toContain(e === "@" ? "@" : e);
  });
});
