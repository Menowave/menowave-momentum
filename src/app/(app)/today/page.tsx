import type { Metadata } from "next";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { loadMomentum } from "@/server/momentum";
import { FOCUSES, fixVerb } from "@/content/focuses";
import { FocusIcon } from "@/components/icons";
import { expertBySlug, shortName } from "@/content/experts";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { phaseState, PHASE_LENGTH_DAYS } from "@/lib/domain/phase";
import { localHour } from "@/lib/domain/dates";
import { frequencyText } from "@/lib/domain/cadence";
import { freqOf } from "@/server/momentum";
import { ButtonLink, Card, Hint, Lock } from "@/components/ui";
import { SkinnyWave } from "@/components/brand";
import { ActionCircle, RestDayButton } from "./checkin";

export const metadata: Metadata = { title: "Today" };

function greeting(hour: number) {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function Today({ searchParams }: PageProps<"/today">) {
  const v = await requireOnboarded();
  const { setup } = await searchParams;
  const m = await loadMomentum(v);
  const focus = FOCUSES[v.cycle.focus];
  const lead = expertBySlug(focus.lead)!;
  const plus = hasPlusFeatures(v.tier);
  const phase = phaseState(v.cycle.startedOn, v.today, m.lastCheckin);
  const active = m.items.filter((a) => a.status === "active");
  const paused = m.items.filter((a) => a.status === "paused");
  const hasPersonal = m.items.some((a) => a.kind === "personal");
  const hasExpert = m.items.some((a) => a.kind === "expert" && !a.locked);
  const fixOpened = v.unlockedFixes.includes(v.cycle.focus) || plus;

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-[1.8rem]">
          {greeting(localHour(new Date(), v.timezone))}
          {v.firstName ? `, ${v.firstName}` : ""}.
        </h1>
        <p className="mt-2 flex items-center gap-2 text-muted">
          <FocusIcon focus={focus.key} size={32} />
          <span>{focus.title} · Day {phase.displayDay} of {PHASE_LENGTH_DAYS}</span>
        </p>
        <SkinnyWave className="mt-2 h-3 w-28 text-teal" />
      </header>

      {setup && <p role="status" className="rounded-2xl bg-sea p-4 font-medium">Your Actions are saved. Tap the circle when you&apos;re done.</p>}

      {phase.inactive && (
        <Card tone="mist">
          <h2 className="text-[1.15rem]">Welcome back. We&apos;re glad you&apos;re here.</h2>
          <p className="mt-1">Pick up where you left off, or choose a focus that fits your life right now.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href="/focus" className="min-h-12 py-3 font-semibold text-berry underline">Review my focus</Link>
          </div>
        </Card>
      )}

      {phase.reachedSixty && (
        <Card tone="sea">
          <h2 className="text-[1.15rem]">It&apos;s been {phase.day} days since you started {focus.shortLabel}.</h2>
          <p className="mt-1">That&apos;s worth celebrating. Life changes fast. Want to see what needs your attention now?</p>
          <Link href="/focus" className="mt-2 inline-block min-h-12 py-3 font-semibold text-berry underline">See my options</Link>
        </Card>
      )}

      <section aria-labelledby="streak-h" className="flex items-center justify-between rounded-3xl bg-mist p-5">
        <div>
          <h2 id="streak-h" className="text-[1rem] font-medium text-muted">Showing up streak</h2>
          <p className="font-display text-[2rem] font-semibold leading-none">
            {m.streak.current} <span className="text-[1rem] font-medium">{m.streak.current === 1 ? "day" : "days"}</span>
          </p>
          {plus && m.streak.freezesBanked > 0 && <p className="mt-1 text-[0.85rem] text-muted">1 streak freeze saved for a busy day</p>}
          {plus && m.streak.frozenDays.length > 0 && <p className="mt-1 text-[0.85rem] text-muted">A freeze covered a missed day. No shame, just momentum.</p>}
        </div>
        <p className="max-w-[10rem] text-right text-[0.85rem] text-muted">
          {m.streak.checkedInToday ? "You showed up today." : "One check-in a day counts. Rest days too."}
        </p>
      </section>

      <section aria-labelledby="actions-h" className="flex flex-col gap-3">
        <div>
          <h2 id="actions-h" className="text-[1.3rem]">My Momentum</h2>
          {!m.familiar && active.length > 0 && <Hint>Tap the circle when you&apos;re done. Tap it again to undo.</Hint>}
        </div>

        {!hasPersonal && (
          <Card tone="blush">
            <h3 className="text-[1.1rem]">Make it yours</h3>
            <p className="mt-1">Type one small thing you&apos;d love to do for yourself.</p>
            <ButtonLink href="/momentum/setup" className="mt-3">Set up my Action</ButtonLink>
          </Card>
        )}

        {active.map((a) => (
          <div key={a.id} className={`flex items-center gap-4 rounded-3xl border p-4 ${a.locked ? "border-dashed border-line bg-mist/50" : "border-line"}`}>
            {a.locked ? (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-line text-muted"><Lock /></span>
            ) : (
              <ActionCircle id={a.id} label={a.label} done={a.progress.doneToday} />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[0.8rem] font-semibold uppercase tracking-wide text-muted">{a.kind === "personal" ? "My personal Action" : `From ${shortName(lead)}`}</p>
              <p className="font-medium">
                {a.label}
                {a.target_value ? ` · ${Number(a.target_value).toLocaleString()} ${a.target_unit ?? ""}` : ""}
              </p>
              <p className="text-[0.9rem] text-muted">
                {frequencyText(freqOf(a))} · {a.progress.label}
                {a.progress.weeklyGoalMet && a.frequency_type === "weekly" ? " · goal met" : ""}
              </p>
              {a.locked ? (
                <Link href="/upgrade" className="text-[0.9rem] font-semibold text-berry underline">Part of Plus. Your history is saved.</Link>
              ) : (
                <Link href={`/actions/${a.id}`} className="inline-flex min-h-10 items-center text-[0.9rem] font-semibold text-berry underline">
                  {m.familiar ? "Edit" : "Edit this Action"}
                </Link>
              )}
            </div>
          </div>
        ))}

        {paused.length > 0 && (
          <p className="text-[0.9rem] text-muted">
            Paused: {paused.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ", "}
                <Link href={`/actions/${p.id}`} className="text-berry underline">{p.label}</Link>
              </span>
            ))}
          </p>
        )}

        {!m.streak.checkedInToday && active.length > 0 && <RestDayButton />}

        {plus && !hasExpert && (
          <Card tone="sea">
            <p>Add {shortName(lead)}&apos;s 2 suggested Actions for {focus.shortLabel}.</p>
            <ButtonLink href="/momentum/setup" variant="secondary" className="mt-3">Add expert Actions</ButtonLink>
          </Card>
        )}

        {!plus && (
          <Card tone="mist">
            <p className="flex items-center gap-2 font-semibold"><Lock /> 2 expert Actions from {lead.name}</p>
            <ul className="mt-2 list-disc pl-6 text-muted">
              {focus.actions.map((t) => <li key={t.key}>{t.label}</li>)}
            </ul>
            <Link href="/upgrade?from=actions" className="mt-2 inline-block min-h-12 py-3 font-semibold text-berry underline">See what Plus adds</Link>
          </Card>
        )}
      </section>

      <section aria-labelledby="fix-h">
        <Card tone="sea">
          <h2 id="fix-h" className="text-[0.9rem] font-semibold uppercase tracking-wide text-muted">Your Expert Fix</h2>
          <p className="mt-1 font-display text-[1.2rem] font-semibold">{focus.fix.title}</p>
          <p className="text-muted">with {lead.name}</p>
          <ButtonLink href={`/fix/${focus.key}`} variant={fixOpened ? "secondary" : "primary"} className="mt-3">
            {fixVerb(focus.fix)} my Expert Fix
          </ButtonLink>
        </Card>
      </section>
    </div>
  );
}
