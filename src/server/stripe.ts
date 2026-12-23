import "server-only";
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: Stripe | null = null;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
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
