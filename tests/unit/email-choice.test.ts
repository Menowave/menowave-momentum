import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown> & { id: string };
let row: Row | null = null;
const sendToGhl = vi.fn<(r: unknown, o?: { optOut?: boolean }) => Promise<boolean>>(async () => true);

vi.mock("@/server/leads", () => ({ sendToGhl: (r: unknown, o?: { optOut?: boolean }) => sendToGhl(r, o) }));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: () => {
      const q = {
        select: () => q,
        eq: () => q,
        update: (r: object) => { row = { ...row!, ...r }; return q; },
        insert: (r: object) => { row = { id: "1", ...r }; return q; },
        single: async () => ({ data: row, error: null }),
        maybeSingle: async () => ({ data: row, error: null }),
      };
      return q;
    },
  }),
}));

import { setEmailChoice } from "@/server/email-choice";
const choose = (on: boolean) => setEmailChoice({ email: "Dana@example.com", userId: "u1", firstName: "Dana", on });

describe("Account's email box", () => {
  beforeEach(() => { row = null; sendToGhl.mockClear(); });

  it("a new yes is saved with the wording and sent", async () => {
    await choose(true);
    expect(row).toMatchObject({ email: "dana@example.com", email_opt_in: true });
    expect(row!.email_opt_in_text).toMatch(/unsubscribe/);
    expect(sendToGhl).toHaveBeenCalledWith(expect.anything(), { optOut: false });
  });
  it("saving without changing the box sends nothing", async () => {
    await choose(false);
    row = { id: "1", email_opt_in: true };
    await choose(true);
    expect(sendToGhl).not.toHaveBeenCalled();
  });
  it("a no is passed on when she was sent there before", async () => {
    row = { id: "1", email_opt_in: true, ghl_sent_at: "2027-01-04T00:00:00Z" };
    await choose(false);
    expect(row!.email_opt_in).toBe(false);
    expect(sendToGhl).toHaveBeenCalledWith(expect.anything(), { optOut: true });
  });
  it("a no stays in the app when she was never sent", async () => {
    row = { id: "1", email_opt_in: true, ghl_sent_at: null };
    await choose(false);
    expect(row!.email_opt_in).toBe(false);
    expect(sendToGhl).not.toHaveBeenCalled();
  });
});
