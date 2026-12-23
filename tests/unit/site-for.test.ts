import { describe, expect, it } from "vitest";
import { siteFor } from "@/lib/env";

describe("siteFor", () => {
  it("keeps a member on the address she is using", () => {
    expect(siteFor(new Request("https://app.menowave.org/api/stripe/checkout"))).toBe("https://app.menowave.org");
    expect(siteFor(new Request("https://menowave-momentum.vercel.app/api/stripe/portal"))).toBe("https://menowave-momentum.vercel.app");
  });
  it("never sends Stripe back to an unknown host", () => {
    expect(siteFor(new Request("https://evil.example/api/stripe/checkout"))).not.toContain("evil");
  });
});
