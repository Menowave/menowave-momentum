import type { Metadata } from "next";
import Link from "next/link";
import { COMMUNITY, DOUBLE_PAY_NOTE } from "@/content/links";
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
        {v.tier === "plus" && <ClubCard />}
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

      <ClubCard />

      <p className="text-[0.85rem] text-muted">Menopause Momentum supports healthy routines. It doesn&apos;t promise specific health results.</p>
    </div>
  );
}

/**
 * The Club pitch (Suzi, Jan 1 2027: make it the most tempting next step). Suzi confirmed: under 50 members, each expert
 * live monthly (~15 calls a month), hormone Q&A monthly, trainer plan under 2 hours a week. Say "support", not "care". Facts match the "Club vs MEC" doc for Jen.
 * Rules: the Club teaches and answers live; only MEC has personal plans and weekly check-ins. Experts never set or
 * change a hormone dose. Say what she'll learn, never promise results.
 */
function ClubCard() {
  return (
    <Card tone="mist">
      <h2 className="text-[1.36rem]">Ask live experts who get menopause. No appointment, no generic advice, and they&apos;ll actually listen!</h2>
      <p className="mt-2 font-medium">Know what to do, but can&apos;t stick with it or find the time? The Club helps you actually do it and stick to it.</p>
      <ul className="mt-3 flex flex-col gap-3">
        {[
          ["🎥", "Every expert goes live every month. Face to face, a whole hour, and you can just listen if you'd rather."],
          ["🥗", "A dietitian shows you how to eat for weight loss, without counting calories."],
          ["🏋️", "A trainer shows you how to lift to lose fat and build muscle, in under 2 hours a week."],
          ["💬", "Ask a hormone expert your questions every month, so you know what to ask your own doctor."],
          ["🤝", "One team of experts who work together, instead of waiting weeks for a rushed 7-minute appointment."],
        ].map(([icon, t]) => (
          <li key={t} className="flex gap-3">
            <span aria-hidden className="text-[1.2rem]">{icon}</span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.95rem]">Try it free for 7 days, then $67 a month for our first 50 members. Get in before the price goes up. Cancel anytime. Plus is included.</p>
      <a href={COMMUNITY.club.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#3fb6c4] to-[#1d8a96] px-6 py-3 font-semibold text-white">
        Try The Club free for 7 days
      </a>
      <a href={COMMUNITY.chat.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-full border-2 border-[#1d8a96] px-6 py-3 font-semibold text-[#156b75]">
        Not sure? Talk to us free for 15 minutes
      </a>
      <Link href="/account/access" className="block min-h-12 py-3 font-medium text-berry underline underline-offset-4">Already a member? Activate access</Link>
      <a href={COMMUNITY.mec.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-medium text-rose underline underline-offset-4">
        Or explore the Menopause Empowerment Circle (MEC)
      </a>
      <p className="mt-2 rounded-xl bg-white/70 p-3 text-[0.9rem]">{DOUBLE_PAY_NOTE}</p>
    </Card>
  );
}
