import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/server/viewer";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { stripe, stripeConfigured, syncSubscription } from "@/server/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Finishing up" };

/**
 * Return page after checkout. Access is never granted from the URL. If the webhook hasn't landed yet,
 * we ask Stripe directly (server to server) and reconcile, which also covers a missed webhook.
 */
export default async function Processing({ searchParams }: PageProps<"/upgrade/processing">) {
  const v = await requireViewer();
  const { session_id } = await searchParams;
  let plus = hasPlusFeatures(v.tier);

  if (!plus && typeof session_id === "string" && stripeConfigured()) {
    try {
      const s = await stripe().checkout.sessions.retrieve(session_id);
      if (s.client_reference_id === v.userId && s.status === "complete" && s.subscription) {
        const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        const row = await syncSubscription(supabaseAdmin(), await stripe().subscriptions.retrieve(subId));
        plus = ["active", "trialing", "past_due"].includes(row.status);
      }
    } catch {
      // Fall through to the pending state; the webhook will still grant access.
    }
  }

  if (plus)
    return (
      <div className="flex flex-col gap-4 pt-4">
        <h1 className="text-[2.12rem]">Welcome to Plus.</h1>
        <p>Your full plan is unlocked. Let&apos;s add your Aligned Actions.</p>
        <Link href="/momentum/setup" className="inline-flex min-h-12 items-center justify-center rounded-full bg-berry px-6 font-semibold text-white">Set up my Aligned Actions</Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-4 pt-4" role="status">
      <h1 className="text-[1.89rem]">Finishing up your upgrade…</h1>
      <p>This usually takes a few seconds. This page will update on its own.</p>
      <p className="text-[0.9rem] text-muted">Still waiting after a minute? You won&apos;t be charged twice. Refresh later or contact support.</p>
      <AutoRefresh />
    </div>
  );
}
