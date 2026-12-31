import type { Metadata } from "next";
import Link from "next/link";
import { COMMUNITY } from "@/content/links";
import { requireViewer } from "@/server/viewer";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { FOCUSES } from "@/content/focuses";
import { Button, Card, PageTitle, StagingFlag } from "@/components/ui";
import { stripeConfigured, stripeTestMode } from "@/server/stripe";
import { betaPlusState, untilLabel } from "@/server/beta";

export const metadata: Metadata = { title: "Menopause Momentum Plus" };

export default async function Upgrade({ searchParams }: PageProps<"/upgrade">) {
  const v = await requireViewer();
  const { canceled, error } = await searchParams;
  const focus = v.cycle ? FOCUSES[v.cycle.focus] : null;

  const beta = betaPlusState(v.memberships);
  const until = beta ? untilLabel(beta.until) : "";
  if (hasPlusFeatures(v.tier) && beta?.state !== "active")
    return (
      <div className="flex flex-col gap-4">
        <PageTitle title="You have Plus" />
        <p>Everything in Plus is unlocked for you.</p>
        <Link href="/today" className="min-h-12 py-3 font-semibold text-berry underline">Back to Today</Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      {/* Jen + Suzi approved, Dec 20 2026. No outcome claims ("3x faster" was cut). */}
      <PageTitle eyebrow="Menopause Momentum Plus" title="Plus gives you the full 3-Action plan for your Take Back Target, so you never have to wonder what to do next." />
      {beta?.state === "active" && (
        <Card tone="sea">
          <p className="font-semibold">Your free Plus runs through {until}. 💜</p>
          <p className="mt-1 text-[0.95rem]">If you start Plus now, you won&apos;t be charged until then, and nothing changes in the meantime.</p>
        </Card>
      )}
      {beta?.state === "ended" && (
        <Card tone="sea">
          <p className="font-semibold">Thank you for testing with us. Your free Plus has ended.</p>
          <p className="mt-1 text-[0.95rem]">Your own Action and your history are still here. Keep Plus to get your Aligned Actions back.</p>
        </Card>
      )}
      {canceled && <p role="status" className="rounded-2xl bg-sea p-3">No problem. You weren&apos;t charged.</p>}
      {error === "paused" && <p role="status" className="rounded-2xl bg-blush p-3">Upgrading is paused for a little while. Nothing was charged. Please try again later today.</p>}
      {error === "not-configured" && <StagingFlag>Stripe test mode isn&apos;t connected yet, so checkout is turned off.</StagingFlag>}

      <Card tone="blush">
        <ul className="flex flex-col gap-2">
          {[
            "Every Momentum Guide matched to your results",
            focus ? `2 Aligned Actions designed by ${focus.lead === "suzi-barrett" ? "Suzi" : "your lead expert"}, editable to fit your life` : "2 Aligned Actions designed by our experts, editable to fit your life",
            "Your private journal for symptoms, mood, energy and sleep",
            "Streak freezes and milestones",
            "Change your Take Back Target or retake the quiz any time",
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden className="text-berry">✓</span> {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 font-display text-[1.6rem] font-semibold">$9.99<span className="text-[1rem] font-medium"> / month</span></p>
        <p className="text-[0.9rem] text-muted">
          Renews monthly at $9.99 until you cancel. Cancel any time in Account; you keep Plus until the end of the month you paid for. Your own Action and history always stay yours.
        </p>
        <form action="/api/stripe/checkout" method="post" className="mt-4">
          <Button type="submit" className="w-full" disabled={!stripeConfigured()}>Start Plus</Button>
        </form>
        <p className="mt-2 text-[0.85rem] text-muted">Secure checkout by Stripe.{stripeTestMode() ? " Beta: test mode only, no real charges." : ""}</p>
      </Card>

      <Card tone="mist">
        <h2 className="text-[1.36rem]">Ask live experts who get menopause. No appointment, no generic advice, and they&apos;ll actually listen!</h2>
        <p className="mt-1">Live calls and women who get it, in The Club by Menowave. Plus is included with your membership.</p>
        <a href={COMMUNITY.club.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#3fb6c4] to-[#1d8a96] px-6 py-3 font-semibold text-white">
          Upgrade to The Club
        </a>
        <Link href="/account/access" className="block min-h-12 py-3 font-medium text-berry underline underline-offset-4">Already a member? Activate access</Link>
        <a href={COMMUNITY.mec.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-medium text-rose underline underline-offset-4">
          Or explore the Menopause Empowerment Circle (MEC)
        </a>
      </Card>

      <p className="text-[0.85rem] text-muted">Menopause Momentum supports healthy routines. It doesn&apos;t promise specific health results.</p>
    </div>
  );
}
