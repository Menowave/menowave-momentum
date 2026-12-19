import { NextResponse } from "next/server";
import { stripe, handleStripeEvent } from "@/server/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ error: "missing signature" }, { status: 400 });
  const body = await req.text();
  let event;
  try {
    event = await stripe().webhooks.constructEventAsync(body, sig, secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  try {
    await handleStripeEvent(supabaseAdmin(), event, (id) => stripe().subscriptions.retrieve(id));
    return NextResponse.json({ received: true });
  } catch {
    // 500 makes Stripe retry later. No payload details are logged.
    console.error("stripe webhook failed", event.id, event.type);
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
