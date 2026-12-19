import { describe, expect, it } from "vitest";
import { effectiveTier, fixAccess } from "@/lib/domain/entitlements";

describe("effectiveTier", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  it("free with no memberships", () => expect(effectiveTier([], now)).toBe("free"));
  it("active, trialing and past_due grant access; canceled and pending do not", () => {
    expect(effectiveTier([{ tier: "plus", status: "active", expires_at: null }], now)).toBe("plus");
    expect(effectiveTier([{ tier: "plus", status: "trialing", expires_at: null }], now)).toBe("plus");
    expect(effectiveTier([{ tier: "plus", status: "past_due", expires_at: null }], now)).toBe("plus");
    expect(effectiveTier([{ tier: "plus", status: "canceled", expires_at: null }], now)).toBe("free");
    expect(effectiveTier([{ tier: "club", status: "pending", expires_at: null }], now)).toBe("free");
  });
  it("expired comp grants nothing", () => {
    expect(effectiveTier([{ tier: "club", status: "active", expires_at: "2026-12-19T00:00:00Z" }], now)).toBe("free");
  });
  it("highest tier wins", () => {
    expect(effectiveTier([{ tier: "plus", status: "active", expires_at: null }, { tier: "mec", status: "active", expires_at: null }], now)).toBe("mec");
  });
});

describe("fixAccess", () => {
  const base = { currentFocus: "sleep" as const, rankedFocuses: ["sleep", "nervous", "fitness"] as ("sleep" | "nervous" | "fitness")[], unlockedFocuses: [] as ("sleep" | "nervous")[] };
  it("free: chosen focus is available before opening anything", () => {
    expect(fixAccess({ ...base, tier: "free", focus: "sleep" })).toEqual({ allowed: true, reason: "free-available" });
    expect(fixAccess({ ...base, tier: "free", focus: "nervous" }).allowed).toBe(false);
  });
  it("free: after one Fix is opened, switching focus doesn't unlock another", () => {
    expect(fixAccess({ ...base, tier: "free", focus: "nervous", currentFocus: "nervous", unlockedFocuses: ["sleep"] })).toEqual({ allowed: false, reason: "free-used" });
    expect(fixAccess({ ...base, tier: "free", focus: "sleep", currentFocus: "nervous", unlockedFocuses: ["sleep"] }).allowed).toBe(true);
  });
  it("plus: any ranked or current focus", () => {
    expect(fixAccess({ ...base, tier: "plus", focus: "fitness" }).allowed).toBe(true);
    expect(fixAccess({ ...base, tier: "plus", focus: "finances" as never }).allowed).toBe(false);
    expect(fixAccess({ ...base, tier: "club", focus: "nervous" }).allowed).toBe(true);
  });
});
