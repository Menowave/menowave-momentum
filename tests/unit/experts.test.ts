import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EXPERTS } from "@/content/experts";
import { FOCUSES } from "@/content/focuses";

describe("expert content", () => {
  it("has 14 experts with unique slugs", () => {
    expect(EXPERTS).toHaveLength(14);
    expect(new Set(EXPERTS.map((e) => e.slug)).size).toBe(14);
  });

  it("gives every expert their own photo, and the file exists", () => {
    for (const e of EXPERTS) {
      expect(e.photo, e.slug).toBe(`/experts/${e.slug}.webp`);
      expect(existsSync(join(process.cwd(), "public", e.photo!)), e.slug).toBe(true);
    }
  });

  it("never makes Dr. Rimka a lead expert (founder direction, Dec 20 2026)", () => {
    for (const f of Object.values(FOCUSES)) expect(f.lead).not.toBe("stephanie-rimka");
  });

  it("only references experts that exist", () => {
    const slugs = new Set(EXPERTS.map((e) => e.slug));
    for (const f of Object.values(FOCUSES)) {
      expect(slugs.has(f.lead), f.key).toBe(true);
      for (const s of f.supporting) expect(slugs.has(s), `${f.key}:${s}`).toBe(true);
    }
  });
});
