import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { isMissing, stripe, stripeConfigured } from "@/server/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { siteFor } from "@/lib/env";

async function portal(req: Request) {
  const site = siteFor(req);
  const viewer = await getViewer();
  if (!viewer) return NextResponse.redirect(`${site}/signin?next=/account`, 303);
  if (!stripeConfigured()) return NextResponse.redirect(`${site}/account?billing=not-configured`, 303);
  const { data } = await supabaseAdmin().from("stripe_customers").select("customer_id").eq("user_id", viewer.userId).maybeSingle();
  if (!data) return NextResponse.redirect(`${site}/upgrade`, 303);
  try {
    const session = await stripe().billingPortal.sessions.create({ customer: data.customer_id, return_url: `${site}/account` });
    return NextResponse.redirect(session.url, 303);
  } catch (e) {
    // A sandbox customer after live keys go in: nothing to manage in this mode.
    if (isMissing(e)) return NextResponse.redirect(`${site}/upgrade`, 303);
    throw e;
  }
}
export const POST = portal;
export const GET = portal;
