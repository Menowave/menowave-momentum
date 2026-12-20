import { describe, expect, it } from "vitest";
import { POOLS, SIMPLE, lineForDay, nextLine, milestoneCheer, isJokeDay, type PoolKey } from "@/content/voice";
import { BREATHERS } from "@/content/validation";

const BANNED = [/fridge/i, /walk(ed)? into (a|the) (room|kitchen)/i, /reading glasses/i, /\bfocus\b/i, /\bfix\b/i];

describe("voice", () => {
  it("never repeats a daily line two days running", () => {
    for (const pool of Object.keys(POOLS) as PoolKey[]) {
      let prev = "";
      for (let d = 1; d <= 28; d++) {
        const line = lineForDay(pool, `2027-01-${String(d).padStart(2, "0")}`);
        expect(line).not.toBe(prev);
        prev = line;
      }
    }
  });
  it("never repeats the last client line", () => {
    for (let i = 0; i < 6; i++) expect(nextLine("actionDone", i, () => i / 6).index).not.toBe(i);
  });
  it("avoids the cliches and words Suzi ruled out", () => {
    const all = [...Object.values(POOLS).flat(), ...Object.values(SIMPLE).flat(), ...[1, 7, 14, 30, 60].map((m) => milestoneCheer(m)!)];
    for (const line of all) for (const b of BANNED) expect(line).not.toMatch(b);
  });
  it("calm screens follow Jen's rules (no stock lines, no 'crazy')", () => {
    const stock = [/not alone/i, /deserve/i, /crazy/i, /we see you/i, ...BANNED];
    for (const b of BREATHERS) for (const t of [b.eyebrow, b.title, b.body, b.cta]) for (const r of stock) expect(t).not.toMatch(r);
  });
  it("shows a joke only about one day in three", () => {
    let jokes = 0;
    for (let d = 1; d <= 30; d++) if (isJokeDay(`2027-01-${String(d).padStart(2, "0")}`)) jokes++;
    expect(jokes).toBe(10);
    const jokesSet = new Set<string>(POOLS.doneForToday);
    let shown = 0;
    for (let d = 1; d <= 30; d++) if (jokesSet.has(lineForDay("doneForToday", `2027-01-${String(d).padStart(2, "0")}`))) shown++;
    expect(shown).toBe(10);
  });
});
