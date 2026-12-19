import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { stripe, stripeConfigured } from "@/server/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

async function portal() {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.redirect(`${env.siteUrl}/signin?next=/account`, 303);
  if (!stripeConfigured()) return NextResponse.redirect(`${env.siteUrl}/account?billing=not-configured`, 303);
  const { data } = await supabaseAdmin().from("stripe_customers").select("customer_id").eq("user_id", viewer.userId).maybeSingle();
  if (!data) return NextResponse.redirect(`${env.siteUrl}/upgrade`, 303);
  const session = await stripe().billingPortal.sessions.create({ customer: data.customer_id, return_url: `${env.siteUrl}/account` });
  return NextResponse.redirect(session.url, 303);
}
export const POST = portal;
export const GET = portal;
