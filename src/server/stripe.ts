import "server-only";
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: Stripe | null = null;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  // Live payments approved by Suzi and switched on Dec 29-30 2026 (live key, price and webhook set in Vercel Production).
  if (!key.startsWith("sk_test_") && process.env.ALLOW_LIVE_STRIPE !== "true") {
    // Safety rail: live charges stay off until Suzi approves the cutover.
    throw new Error("Live Stripe keys are blocked. Set ALLOW_LIVE_STRIPE=true only after founder approval.");
  }
  client ??= new Stripe(key);
  return client;
}

/** Sandbox keys: the Plus page says no real charges. Disappears by itself once live keys go in. */
export const stripeTestMode = () => (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_");

export const stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PLUS);

/** Emergency switch (Vercel env PAYMENTS_PAUSED=true + redeploy): new checkouts stop, nobody loses access. */
export const paymentsPaused = () => process.env.PAYMENTS_PAUSED === "true";

/** True when Stripe says an id doesn't exist in this mode (e.g. a sandbox id after live keys go in). */
export const isMissing = (e: unknown) => {
  const err = e as { code?: string; statusCode?: number } | null;
  return err?.code === "resource_missing" || err?.statusCode === 404;
};

/**
 * Her Stripe customer in the CURRENT mode. Ids saved during the sandbox beta don't exist in live mode,
 * so a missing or deleted customer is replaced with a new one (only email + opaque user id, no health data).
 */
export async function customerFor(admin: SupabaseClient, userId: string, email: string | null | undefined): Promise<string> {
  const s = stripe();
  const { data } = await admin.from("stripe_customers").select("customer_id").eq("user_id", userId).maybeSingle();
  if (data?.customer_id) {
    try {
      const c = await s.customers.retrieve(data.customer_id);
      if (!("deleted" in c && c.deleted)) return c.id;
    } catch (e) {
      if (!isMissing(e)) throw e;
    }
  }
  const mode = stripeTestMode() ? "test" : "live";
  const c = await s.customers.create({ email: email ?? undefined, metadata: { user_id: userId } }, { idempotencyKey: `customer-${mode}-${userId}` });
  await admin.from("stripe_customers").upsert({ user_id: userId, customer_id: c.id }, { onConflict: "user_id" });
  return c.id;
}

/** Subscriptions that exist in the current Stripe mode (sandbox ones vanish once live keys go in). */
export async function liveSubscriptionIds(ids: string[]): Promise<string[]> {
  const s = stripe();
  const out: string[] = [];
  for (const id of ids) {
    try {
      await s.subscriptions.retrieve(id);
      out.push(id);
    } catch (e) {
      if (!isMissing(e)) throw e;
    }
  }
  return out;
}

type MembershipStatus = "active" | "trialing" | "past_due" | "canceled" | "pending" | "incomplete" | "unpaid";
const mapStatus = (s: string): MembershipStatus =>
  (["active", "trialing", "past_due", "canceled", "incomplete", "unpaid"] as const).includes(s as never)
    ? (s as MembershipStatus)
    : s === "incomplete_expired" || s === "paused"
      ? "canceled"
      : "pending";

/** Upserts the Plus membership row from Stripe's view of a subscription (the source of truth). */
export async function syncSubscription(admin: SupabaseClient, sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let userId = (sub.metadata?.user_id as string | undefined) ?? null;
  if (!userId) {
    const { data } = await admin.from("stripe_customers").select("user_id").eq("customer_id", customerId).maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) throw new Error(`No user for customer ${customerId}`);
  const periodEnd = sub.items?.data?.[0]?.current_period_end;
  const row = {
    user_id: userId,
    tier: "plus" as const,
    source: "stripe" as const,
    status: mapStatus(sub.status),
    stripe_subscription_id: sub.id,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
  };
  const { error } = await admin.from("memberships").upsert(row, { onConflict: "stripe_subscription_id" });
  if (error) throw error;
  return row;
}

/**
 * Processes one verified webhook event exactly once. Access is granted ONLY here, never by the
 * checkout return URL. Re-deliveries are recorded and skipped.
 */
export async function handleStripeEvent(admin: SupabaseClient, event: Stripe.Event, fetchSubscription: (id: string) => Promise<Stripe.Subscription>) {
  const { error: dupe } = await admin.from("billing_events").insert({ stripe_event_id: event.id, type: event.type });
  if (dupe) {
    const { data } = await admin.from("billing_events").select("processed_at").eq("stripe_event_id", event.id).maybeSingle();
    if (data?.processed_at) return { skipped: true };
  }
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.mode === "subscription" && s.subscription) {
          const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
          await syncSubscription(admin, await fetchSubscription(subId));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
      case "customer.subscription.trial_will_end":
        // Re-fetch so out-of-order deliveries always converge on Stripe's current state.
        await syncSubscription(admin, await fetchSubscription((event.data.object as Stripe.Subscription).id));
        break;
      case "invoice.payment_failed":
      case "invoice.paid": {
        const inv = event.data.object as Stripe.Invoice & { parent?: { subscription_details?: { subscription?: string } } };
        const subId = inv.parent?.subscription_details?.subscription;
        if (subId) await syncSubscription(admin, await fetchSubscription(subId));
        break;
      }
      default:
        break;
    }
    await admin.from("billing_events").update({ processed_at: new Date().toISOString(), error: null }).eq("stripe_event_id", event.id);
    return { skipped: false };
  } catch (e) {
    await admin.from("billing_events").update({ error: String(e).slice(0, 500) }).eq("stripe_event_id", event.id);
    throw e;
  }
}
