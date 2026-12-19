/**
 * Billing state machine against the local database: access is granted only by verified events,
 * replays are ignored, cancel/failed payment/renewal converge on Stripe's state.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import Stripe from "stripe";
import { handleStripeEvent } from "@/server/stripe";
import { effectiveTier } from "@/lib/domain/entitlements";

const env = Object.fromEntries(readFileSync(".env.local", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let userId = "";
let subState: Partial<Stripe.Subscription> = {};
const subId = `sub_test_${Date.now()}`;
const fetchSub = async () => ({ id: subId, customer: "cus_test", metadata: { user_id: userId }, items: { data: [{ current_period_end: 1_900_000_000 }] }, cancel_at_period_end: false, ...subState }) as unknown as Stripe.Subscription;
const ev = (id: string, type: string, object: object) => ({ id, type, data: { object } }) as unknown as Stripe.Event;
const tier = async () => effectiveTier((await admin.from("memberships").select("tier, status, expires_at").eq("user_id", userId)).data as never);

beforeAll(async () => {
  const { data } = await admin.auth.admin.createUser({ email: `billing-${Date.now()}@example.test`, email_confirm: true });
  userId = data.user!.id;
});

describe("stripe webhook handling", () => {
  it("checkout completion grants Plus", async () => {
    subState = { status: "active" };
    await handleStripeEvent(admin, ev(`evt_a_${subId}`, "checkout.session.completed", { mode: "subscription", subscription: subId }), fetchSub);
    expect(await tier()).toBe("plus");
  });

  it("replaying the same event is a no-op", async () => {
    subState = { status: "canceled" }; // would revoke if re-processed
    const r = await handleStripeEvent(admin, ev(`evt_a_${subId}`, "checkout.session.completed", { mode: "subscription", subscription: subId }), fetchSub);
    expect(r.skipped).toBe(true);
    expect(await tier()).toBe("plus");
  });

  it("failed renewal keeps access during retries (past_due), then cancel removes it", async () => {
    subState = { status: "past_due" };
    await handleStripeEvent(admin, ev(`evt_b_${subId}`, "customer.subscription.updated", { id: subId }), fetchSub);
    expect(await tier()).toBe("plus");
    subState = { status: "canceled" };
    await handleStripeEvent(admin, ev(`evt_c_${subId}`, "customer.subscription.deleted", { id: subId }), fetchSub);
    expect(await tier()).toBe("free");
  });

  it("cancel at period end keeps access and records it", async () => {
    subState = { status: "active", cancel_at_period_end: true };
    await handleStripeEvent(admin, ev(`evt_d_${subId}`, "customer.subscription.updated", { id: subId }), fetchSub);
    const { data } = await admin.from("memberships").select("cancel_at_period_end, status").eq("stripe_subscription_id", subId).single();
    expect(data).toEqual({ cancel_at_period_end: true, status: "active" });
    expect(await tier()).toBe("plus");
  });

  it("one row per subscription, no duplicates", async () => {
    const { count } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("user_id", userId);
    expect(count).toBe(1);
  });

  it("an event for an unknown customer fails loudly so Stripe retries", async () => {
    const orphan = async () => ({ id: "sub_orphan", customer: "cus_nobody", metadata: {}, items: { data: [] }, status: "active" }) as unknown as Stripe.Subscription;
    await expect(handleStripeEvent(admin, ev(`evt_e_${subId}`, "customer.subscription.updated", { id: "sub_orphan" }), orphan)).rejects.toThrow();
    const { data } = await admin.from("billing_events").select("processed_at, error").eq("stripe_event_id", `evt_e_${subId}`).single();
    expect(data?.processed_at).toBeNull();
    expect(data?.error).toBeTruthy();
  });
});
