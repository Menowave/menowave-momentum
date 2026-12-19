#!/usr/bin/env node
/**
 * Manual Club / MEC / comp Plus access for the beta (no admin UI yet). Every change is audited.
 *
 *   node --env-file=.env.local scripts/grant-access.mjs grant  --email jane@x.com --tier club --source club_verified --until 2027-03-31 --note "Verified on Skool roster"
 *   node --env-file=.env.local scripts/grant-access.mjs revoke --email jane@x.com --tier club
 *   node --env-file=.env.local scripts/grant-access.mjs list   [--pending]
 *
 * tiers: plus | club | mec     sources: comp | club_verified | mec_verified
 * Never shows journals or quiz answers.
 */
import { createClient } from "@supabase/supabase-js";
import { parseArgs } from "node:util";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { email: { type: "string" }, tier: { type: "string" }, source: { type: "string" }, until: { type: "string" }, note: { type: "string" }, pending: { type: "boolean" }, actor: { type: "string" } },
});
const cmd = positionals[0];
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (use --env-file).");
const db = createClient(url, key, { auth: { persistSession: false } });
const actor = values.actor ?? process.env.USER ?? "admin";

async function userIdFor(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) return u.id;
    if (data.users.length < 1000) break;
  }
  throw new Error(`No app account for ${email}. She needs to sign up first (or uses a different email).`);
}

if (cmd === "grant") {
  const { email, tier, source = "comp", until, note } = values;
  if (!email || !["plus", "club", "mec"].includes(tier) || !["comp", "club_verified", "mec_verified"].includes(source)) throw new Error("Need --email, --tier plus|club|mec, --source comp|club_verified|mec_verified");
  const user_id = await userIdFor(email);
  const row = { user_id, tier, source, status: "active", expires_at: until ? new Date(until).toISOString() : null, recheck_on: until ?? null, note: note ?? null };
  const { error } = await db.from("memberships").insert(row);
  if (error) throw error;
  await db.from("admin_audit").insert({ actor, action: "grant", target_user: user_id, details: { tier, source, until, note } });
  await db.from("access_requests").update({ status: "approved", decided_at: new Date().toISOString() }).eq("user_id", user_id).eq("status", "pending");
  console.log(`Granted ${tier} (${source}) to ${email}${until ? ` until ${until}` : ""}.`);
} else if (cmd === "revoke") {
  const { email, tier } = values;
  const user_id = await userIdFor(email);
  const { data, error } = await db.from("memberships").update({ status: "canceled", expires_at: new Date().toISOString() }).eq("user_id", user_id).eq("tier", tier).neq("source", "stripe").in("status", ["active", "trialing"]).select("id");
  if (error) throw error;
  await db.from("admin_audit").insert({ actor, action: "revoke", target_user: user_id, details: { tier, rows: data.length } });
  console.log(`Revoked ${data.length} ${tier} grant(s) for ${email}. Stripe subscriptions are managed in Stripe.`);
} else if (cmd === "list") {
  if (values.pending) {
    const { data } = await db.from("access_requests").select("program, membership_email, created_at").eq("status", "pending").order("created_at");
    console.table(data);
  } else {
    const { data } = await db.from("memberships").select("tier, source, status, expires_at, note, created_at").order("created_at", { ascending: false }).limit(100);
    console.table(data);
  }
} else {
  console.log("Usage: grant | revoke | list  (see top of file)");
}
