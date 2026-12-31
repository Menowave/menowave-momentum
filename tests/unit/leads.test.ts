import { afterEach, describe, expect, it, vi } from "vitest";
import { ghlPayload, GHL_FIELDS, sendToGhl } from "@/server/leads";
import { normalizeUsPhone, SMS_OPTIN, EMAIL_OPTIN } from "@/content/consents";

const base = { email: "dana@example.com", first_name: "Dana", phone: "+15035551234", email_opt_in: true, email_opt_in_at: "2026-12-21T00:00:00Z", sms_opt_in: false, sms_opt_in_at: null, sms_opt_in_text: null };

describe("GoHighLevel payload", () => {
  it("carries only contact details and consent choices, never health data", () => {
    const p = ghlPayload({ ...base, sms_opt_in: true, sms_opt_in_at: "2026-12-21T00:00:00Z", sms_opt_in_text: SMS_OPTIN.text });
    expect(Object.keys(p).sort()).toEqual([...GHL_FIELDS].sort());
    const json = JSON.stringify(p).toLowerCase();
    for (const bad of ["quiz", "symptom", "focus", "target", "result", "sleep", "hormone", "stage", "score"]) expect(json).not.toContain(bad);
  });
  it("never passes a phone number without text consent", () => {
    expect(ghlPayload(base).phone).toBe("");
    expect(ghlPayload(base).sms_consent_text).toBe("");
  });
});

describe("who is sent to GoHighLevel", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  const setup = () => {
    vi.stubEnv("GHL_LEAD_WEBHOOK_URL", "https://hooks.example.test/x");
    const f = vi.fn(async (...[]: [string, RequestInit]) => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", f);
    return f;
  };
  it("sends a woman who ticked the email box", async () => {
    const f = setup();
    expect(await sendToGhl(base)).toBe(true);
    expect(JSON.parse(String(f.mock.calls[0][1].body)).email_marketing_opt_in).toBe(true);
  });
  it("never sends a woman who left the email box unticked, even with text consent", async () => {
    const f = setup();
    expect(await sendToGhl({ ...base, email_opt_in: false })).toBe(false);
    expect(await sendToGhl({ ...base, email_opt_in: false, sms_opt_in: true })).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it("passes on an opt-out so emails stop", async () => {
    const f = setup();
    expect(await sendToGhl({ ...base, email_opt_in: false }, { optOut: true })).toBe(true);
    expect(JSON.parse(String(f.mock.calls[0][1].body)).email_marketing_opt_in).toBe(false);
  });
});

describe("consent wording", () => {
  it("SMS box names frequency, cost, STOP, HELP and that it isn't a condition of purchase", () => {
    for (const s of ["messages a month", "Msg & data rates may apply", "STOP", "HELP", "isn't required to buy"]) expect(SMS_OPTIN.shown).toContain(s);
    expect(SMS_OPTIN.text).toContain(SMS_OPTIN.shown);
  });
  it("email box says she can unsubscribe", () => expect(EMAIL_OPTIN.text).toMatch(/unsubscribe/));
});

describe("normalizeUsPhone", () => {
  it.each([["(503) 555-1234", "+15035551234"], ["1-503-555-1234", "+15035551234"], ["503.555.1234", "+15035551234"]])("%s", (a, b) => expect(normalizeUsPhone(a)).toBe(b));
  it.each(["555-1234", "123-555-1234", "503-055-1234", "+44 20 7946 0958"])("rejects %s", (a) => expect(normalizeUsPhone(a)).toBeNull());
});
