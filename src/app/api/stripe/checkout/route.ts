import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { stripe, stripeConfigured } from "@/server/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { siteFor } from "@/lib/env";
import { BETA } from "@/server/beta";

export async function POST(req: Request) {
  const viewer = await getViewer();
  const site = siteFor(req);
  if (!viewer) return NextResponse.redirect(`${site}/signin?next=/upgrade`, 303);
  if (!stripeConfigured()) return NextResponse.redirect(`${site}/upgrade?error=not-configured`, 303);

  const admin = supabaseAdmin();
  // Prevent duplicate active Plus subscriptions: send existing subscribers to billing management.
  const { data: existing } = await admin
    .from("memberships")
    .select("id")
    .eq("user_id", viewer.userId)
    .eq("source", "stripe")
    .in("status", ["active", "trialing", "past_due", "incomplete"]);
  if (existing?.length) return NextResponse.redirect(`${site}/api/stripe/portal`, 303);

  const s = stripe();
  let { data: customer } = await admin.from("stripe_customers").select("customer_id").eq("user_id", viewer.userId).maybeSingle();
  if (!customer) {
    // Only the email and an opaque user id go to Stripe. No health information.
    const c = await s.customers.create({ email: viewer.email, metadata: { user_id: viewer.userId } }, { idempotencyKey: `customer-${viewer.userId}` });
    await admin.from("stripe_customers").upsert({ user_id: viewer.userId, customer_id: c.id }, { onConflict: "user_id" });
    customer = { customer_id: c.id };
  }
  const from = new URL(req.url).searchParams.get("from") ?? "upgrade";
  // Beta testers who keep Plus early aren't charged until their free Plus ends (Suzi, Dec 20 2026).
  const { data: gift } = await admin.from("memberships").select("expires_at").eq("user_id", viewer.userId).eq("note", BETA.note).eq("status", "active").maybeSingle();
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
