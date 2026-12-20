import type { Metadata } from "next";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { FOCUSES, fixVerb } from "@/content/focuses";
import { FocusIcon } from "@/components/icons";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { phaseState, PHASE_LENGTH_DAYS } from "@/lib/domain/phase";
import { ButtonLink, Card, Hint, PageTitle } from "@/components/ui";
import { TeamCard } from "@/components/team";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Take Back Target" };

export default async function MyFocus({ searchParams }: PageProps<"/focus">) {
  const v = await requireOnboarded();
  const { new: isNew } = await searchParams;
  const focus = FOCUSES[v.cycle.focus];
  const plus = hasPlusFeatures(v.tier);
  const sb = await supabaseServer();
  const { count } = await sb.from("actions").select("id", { count: "exact", head: true }).eq("user_id", v.userId).neq("status", "archived");
  const phase = phaseState(v.cycle.startedOn, v.today, null);
  const canChange = plus || v.unlockedFixes.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <FocusIcon focus={focus.key} size={56} />
      <PageTitle eyebrow="Your Take Back Target" title={focus.title}>
        {isNew ? "Great choice. Your first step is right below." : `Day ${phase.displayDay} of ${PHASE_LENGTH_DAYS}.`}
      </PageTitle>

      <Card tone="sea">
        <p className="text-[0.85rem] font-semibold uppercase tracking-wide text-muted">Your Expert Fix</p>
        <p className="mt-1 font-display text-[1.25rem] font-semibold">{focus.fix.title}</p>
        <p className="mt-1">{focus.fix.summary}</p>
        <ButtonLink href={`/fix/${focus.key}`} className="mt-4 w-full sm:w-auto">
          {fixVerb(focus.fix)} my Expert Fix
        </ButtonLink>
      </Card>

      {!count && (
        <Card tone="blush">
          <p className="font-semibold">Next: make it yours</p>
          <p className="mt-1">Choose one small Action to start My Momentum.</p>
          <ButtonLink href="/momentum/setup" variant="secondary" className="mt-3">Set up My Momentum</ButtonLink>
        </Card>
      )}

      <TeamCard focus={focus} />

      <section className="flex flex-col gap-2 border-t border-line pt-5">
        <h2 className="text-[1.2rem]">Change my target or retake the quiz</h2>
        <p className="text-muted">
          Consistency creates lasting change. Give your Actions two months to become familiar. If your needs have changed, it&apos;s OK to choose a new target.
        </p>
        {canChange ? (
          <Link href="/focus/change" className="min-h-12 py-3 font-semibold text-berry underline">Change my focus</Link>
        ) : (
          <Hint>
            On Free, your focus stays with the Expert Fix you opened. <Link href="/upgrade?from=focus" className="font-semibold text-berry underline">Plus</Link> lets you switch any time.
          </Hint>
        )}
        <Link href="/quiz" className="min-h-12 py-3 font-semibold text-berry underline">Retake the quiz</Link>
      </section>
    </div>
  );
}
