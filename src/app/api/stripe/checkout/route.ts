import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { customerFor, liveSubscriptionIds, paymentsPaused, stripe, stripeConfigured } from "@/server/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { siteFor } from "@/lib/env";
import { BETA } from "@/server/beta";

export async function POST(req: Request) {
  const viewer = await getViewer();
  const site = siteFor(req);
  if (!viewer) return NextResponse.redirect(`${site}/signin?next=/upgrade`, 303);
  if (!stripeConfigured()) return NextResponse.redirect(`${site}/upgrade?error=not-configured`, 303);
  if (paymentsPaused()) return NextResponse.redirect(`${site}/upgrade?error=paused`, 303);

  const admin = supabaseAdmin();
  // Prevent duplicate active Plus subscriptions: send existing subscribers to billing management.
  const { data: existing } = await admin
    .from("memberships")
    .select("stripe_subscription_id")
    .eq("user_id", viewer.userId)
    .eq("source", "stripe")
    .in("status", ["active", "trialing", "past_due", "incomplete"]);
  const s = stripe();
  // Only subscriptions in the current mode count: sandbox ones from the beta don't block a real purchase.
  const subIds = (existing ?? []).map((m) => m.stripe_subscription_id).filter((x): x is string => !!x);
  if ((await liveSubscriptionIds(subIds)).length) return NextResponse.redirect(`${site}/api/stripe/portal`, 303);

  const customer = { customer_id: await customerFor(admin, viewer.userId, viewer.email) };
  const from = new URL(req.url).searchParams.get("from") ?? "upgrade";
  // Beta testers who keep Plus early aren't charged until their free Plus ends (Suzi, Dec 20 2026).
  const { data: gift } = await admin.from("memberships").select("expires_at").eq("user_id", viewer.userId).eq("note", BETA.note).eq("status", "active").order("expires_at", { ascending: false }).limit(1).maybeSingle();
  const giftEnds = gift?.expires_at ? Math.floor(new Date(gift.expires_at).getTime() / 1000) : 0;
  const trialEnd = giftEnds > Date.now() / 1000 + 2 * 86_400 ? giftEnds : undefined; // Stripe needs 48h+ ahead
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer: customer.customer_id,
    client_reference_id: viewer.userId,
    line_items: [{ price: process.env.STRIPE_PRICE_PLUS!, quantity: 1 }],
    subscription_data: { metadata: { user_id: viewer.userId }, ...(trialEnd ? { trial_end: trialEnd } : {}) },
    allow_promotion_codes: false,
    success_url: `${site}/upgrade/processing?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/upgrade?canceled=1&from=${encodeURIComponent(from)}`,
  });
  return NextResponse.redirect(session.url!, 303);
}
