import type { Metadata } from "next";
import Link from "next/link";
import { COMMUNITY } from "@/content/links";
import { requireViewer } from "@/server/viewer";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { FOCUSES } from "@/content/focuses";
import { Button, Card, PageTitle, StagingFlag } from "@/components/ui";
import { stripeConfigured } from "@/server/stripe";

export const metadata: Metadata = { title: "Menopause Momentum Plus" };

export default async function Upgrade({ searchParams }: PageProps<"/upgrade">) {
  const v = await requireViewer();
  const { canceled, error } = await searchParams;
  const focus = v.cycle ? FOCUSES[v.cycle.focus] : null;

  if (hasPlusFeatures(v.tier))
    return (
      <div className="flex flex-col gap-4">
        <PageTitle title="You have Plus" />
        <p>Everything in Plus is unlocked for you.</p>
        <Link href="/today" className="min-h-12 py-3 font-semibold text-berry underline">Back to Today</Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <PageTitle eyebrow="Menopause Momentum Plus" title={focus ? `${focus.outcomeCta}, with the full plan.` : "Get the full plan."}>
        Do less. Achieve more. One target, two months, three simple Actions.
      </PageTitle>
      {canceled && <p role="status" className="rounded-2xl bg-sea p-3">No problem. You weren&apos;t charged.</p>}
      {error === "not-configured" && <StagingFlag>Stripe test mode isn&apos;t connected yet, so checkout is turned off.</StagingFlag>}

      <Card tone="blush">
        <ul className="flex flex-col gap-2">
          {[
            "Every Momentum Guide matched to your results",
            focus ? `2 Actions designed by ${focus.lead === "suzi-barrett" ? "Suzi" : "your lead expert"}, editable to fit your life` : "2 expert-designed Actions, editable to fit your life",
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
          Renews monthly at $9.99 until you cancel. Cancel any time in Account; you keep Plus until the end of the month you paid for. Your personal Action and history always stay yours.
        </p>
        <form action="/api/stripe/checkout" method="post" className="mt-4">
          <Button type="submit" className="w-full" disabled={!stripeConfigured()}>Start Plus</Button>
        </form>
        <p className="mt-2 text-[0.85rem] text-muted">Secure checkout by Stripe. Beta: test mode only, no real charges.</p>
      </Card>

      <Card tone="mist">
        <h2 className="text-[1.36rem]">Want to feel supported every step of the way?</h2>
        <p className="mt-1">Live calls, real answers and women who get it, in The Club by Menowave. Plus is included with your membership.</p>
        <a href={COMMUNITY.club.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-berry bg-white/80 px-6 py-3 font-semibold text-berry hover:bg-white">
          See The Club
        </a>
        <a href={COMMUNITY.mec.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-12 items-center font-medium text-berry underline underline-offset-4">
          Or explore the Menopause Empowerment Circle (MEC)
        </a>
        <Link href="/account/access" className="block min-h-12 py-3 font-medium text-berry underline underline-offset-4">Already a member? Activate access</Link>
      </Card>

      <p className="text-[0.85rem] text-muted">Menopause Momentum supports healthy routines. It doesn&apos;t promise specific health results.</p>
    </div>
  );
}
