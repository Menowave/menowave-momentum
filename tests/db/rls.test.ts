/**
 * Runs against the local Supabase stack (npx supabase start). Proves per-user isolation and
 * server-only entitlement writes at the database layer, independent of app code.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const URL = env.NEXT_PUBLIC_SUPABASE_URL;
const admin = createClient(URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function makeUser(tag: string) {
  const email = `rls-${tag}-${Date.now()}@example.test`;
  const password = "test-password-123";
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const c = createClient(URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password });
  if (s.error) throw s.error;
  return { id: data.user.id, c };
}

let alice: { id: string; c: SupabaseClient };
let bob: { id: string; c: SupabaseClient };
const anon = createClient(URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });

beforeAll(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
});

describe("row level security", () => {
  it("creates a profile row on sign-up", async () => {
    const { data } = await alice.c.from("profiles").select("id").single();
    expect(data?.id).toBe(alice.id);
  });

  it("anonymous visitors can't read anything", async () => {
    for (const t of ["profiles", "assessments", "journal_entries", "memberships", "actions"]) {
      const { data } = await anon.from(t).select("*");
      expect(data ?? []).toEqual([]);
    }
  });

  it("users can't read or write each other's assessments", async () => {
    const ins = await alice.c.from("assessments").insert({ user_id: alice.id, quiz_version: "v2", responses: {}, ranked: [] }).select().single();
    expect(ins.error).toBeNull();
    const peek = await bob.c.from("assessments").select("*").eq("id", ins.data!.id);
    expect(peek.data).toEqual([]);
    const forge = await bob.c.from("assessments").insert({ user_id: alice.id, quiz_version: "v2", responses: {}, ranked: [] });
    expect(forge.error).not.toBeNull();
  });

  it("free users can't write journal entries or expert actions", async () => {
    const j = await alice.c.from("journal_entries").insert({ user_id: alice.id, entry_type: "mood", scale_value: 3 });
    expect(j.error).not.toBeNull();
    const a = await alice.c.from("actions").insert({ user_id: alice.id, kind: "expert", label: "x", frequency_type: "daily" });
    expect(a.error).not.toBeNull();
    const p = await alice.c.from("actions").insert({ user_id: alice.id, kind: "personal", label: "Walk", frequency_type: "daily" });
    expect(p.error).toBeNull();
  });

  it("only one active personal action per user", async () => {
    const p2 = await alice.c.from("actions").insert({ user_id: alice.id, kind: "personal", label: "Again", frequency_type: "daily" });
    expect(p2.error).not.toBeNull();
  });

  it("users can't grant themselves a membership or admin", async () => {
    const m = await alice.c.from("memberships").insert({ user_id: alice.id, tier: "plus", source: "comp", status: "active" });
    expect(m.error).not.toBeNull();
    const u = await alice.c.from("profiles").update({ is_admin: true }).eq("id", alice.id);
    expect(u.error).not.toBeNull();
    const f = await alice.c.from("fix_unlocks").insert({ user_id: alice.id, focus_key: "sleep" });
    expect(f.error).not.toBeNull();
  });

  it("plus users can journal; others still can't read it; entries stay readable after downgrade", async () => {
    const { data: m } = await admin.from("memberships").insert({ user_id: bob.id, tier: "plus", source: "comp", status: "active" }).select().single();
    const j = await bob.c.from("journal_entries").insert({ user_id: bob.id, entry_type: "symptom", label: "Hot flash", scale_value: 3 }).select().single();
    expect(j.error).toBeNull();
    expect((await alice.c.from("journal_entries").select("*").eq("id", j.data!.id)).data).toEqual([]);
    expect((await alice.c.from("journal_entries").delete().eq("id", j.data!.id).select()).data).toEqual([]);

    await admin.from("memberships").update({ status: "canceled" }).eq("id", m!.id);
    expect((await bob.c.from("journal_entries").select("id").eq("id", j.data!.id)).data).toHaveLength(1);
    const blocked = await bob.c.from("journal_entries").insert({ user_id: bob.id, entry_type: "mood", scale_value: 2 });
    expect(blocked.error).not.toBeNull();
  });

  it("users can't log against someone else's action", async () => {
    const { data: act } = await alice.c.from("actions").select("id").eq("kind", "personal").single();
    const r = await bob.c.from("action_logs").insert({ action_id: act!.id, user_id: bob.id, local_date: "2026-12-19" });
    expect(r.error).not.toBeNull();
  });

  it("billing tables are invisible to users", async () => {
    for (const t of ["stripe_customers", "billing_events", "admin_audit"]) {
      const { data, error } = await alice.c.from(t).select("*");
      expect(error !== null || (data ?? []).length === 0).toBe(true);
    }
  });
});
