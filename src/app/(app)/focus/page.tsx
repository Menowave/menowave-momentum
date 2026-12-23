import type { Metadata } from "next";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { FOCUSES } from "@/content/focuses";
import { FocusIcon } from "@/components/icons";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { phaseState, PHASE_LENGTH_DAYS } from "@/lib/domain/phase";
import { ButtonLink, Hint, PageTitle } from "@/components/ui";
import { TeamCard } from "@/components/team";
import { GuideChip } from "@/components/guide-chip";

export const metadata: Metadata = { title: "My Take Back Target" };

export default async function MyFocus() {
  const v = await requireOnboarded();
  const focus = FOCUSES[v.cycle.focus];
  const plus = hasPlusFeatures(v.tier);
  const phase = phaseState(v.cycle.startedOn, v.today, null);
  const canChange = plus || v.unlockedFixes.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <FocusIcon focus={focus.key} size={56} />
      <PageTitle eyebrow="Your Take Back Target" title={focus.title}>
        {`Day ${phase.displayDay} of ${PHASE_LENGTH_DAYS}. ${focus.outcomeCta}.`}
      </PageTitle>
      <p className="rounded-2xl bg-sea p-4 text-[0.95rem]">
        🧠 Why 60 days? Research shows new habits take about 2 months to stick. So that&apos;s how long you get with each Take Back Target.
      </p>

      <ButtonLink href="/today" className="w-full">Go to my next step</ButtonLink>
      <div className="-mt-2 flex justify-center"><GuideChip focus={focus.key} /></div>

      <TeamCard focus={focus} />

      <section className="flex flex-col gap-2 border-t border-line pt-5">
        <h2 className="text-[1.42rem]">Change my target or retake the quiz</h2>
        <p className="text-muted">
          Consistency creates lasting change. Give your Actions two months to become familiar. If your needs have changed, it&apos;s OK to choose a new target.
        </p>
        {canChange ? (
          <Link href="/focus/change" className="min-h-12 py-3 font-semibold text-berry underline">Change my Take Back Target</Link>
        ) : (
          <Hint>
            On Free, your target stays with the Momentum Guide you opened. <Link href="/upgrade?from=focus" className="font-semibold text-berry underline">Plus</Link> lets you switch any time.
          </Hint>
        )}
        <Link href="/quiz?retake=1" className="min-h-12 py-3 font-semibold text-berry underline">Retake the quiz</Link>
      </section>
    </div>
  );
}
