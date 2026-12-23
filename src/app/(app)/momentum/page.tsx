import type { Metadata } from "next";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { loadMomentum, freqOf } from "@/server/momentum";
import { FOCUSES } from "@/content/focuses";
import { FocusIcon } from "@/components/icons";
import { phaseState, PHASE_LENGTH_DAYS } from "@/lib/domain/phase";
import { addDays, weekStart } from "@/lib/domain/dates";
import { frequencyText } from "@/lib/domain/cadence";
import { ButtonLink, Card, PageTitle } from "@/components/ui";
import { createFirstAction } from "@/server/actions/momentum";
import { LockedActionSlot } from "@/components/locked-action";
import { expertBySlug, shortName } from "@/content/experts";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { MomentumWelcome } from "@/components/momentum-welcome";
import { GuideChip } from "@/components/guide-chip";
import { supabaseServer } from "@/lib/supabase/server";
import { localDate } from "@/lib/domain/dates";

export const metadata: Metadata = { title: "My Momentum" };

const DAY = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_NAME = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
// Suzi's 3 colors = 3 states (Dec 20 2026). A missed day is simply blank.
const STATE = {
  done: { cls: "bg-[#6c6499] border-[#6c6499] text-white", mark: "✓", word: "done" },
  freeze: { cls: "bg-[#8fdde6] border-[#8fdde6] text-[#1d4f56]", mark: "❄", word: "streak freeze" },
  rest: { cls: "bg-[#efb7c7] border-[#efb7c7] text-[#6b2a40]", mark: "☾", word: "rest day" },
} as const;
type State = keyof typeof STATE | null;

/**
 * My Momentum (Suzi, Dec 20 2026): one row per Action, 7 boxes for this week. Done = filled in her
 * colors, today = ringed, days ahead = soft outline. A missed day is just empty: never red, no shame.
 */
export default async function MyMomentum() {
  const v = await requireOnboarded();
  const m = await loadMomentum(v);
  const focus = FOCUSES[v.cycle.focus];
  const lead = expertBySlug(focus.lead)!;
  const plus = hasPlusFeatures(v.tier);
  // What's left today, so My Momentum never sends her round in a circle (Dec 23 2026).
  let extraDone = false;
  if (m.streak.checkedInToday) {
    if (plus) {
      const { data: last } = await (await supabaseServer()).from("journal_entries").select("occurred_at").eq("user_id", v.userId).order("occurred_at", { ascending: false }).limit(1).maybeSingle();
      extraDone = !!last && localDate(new Date(last.occurred_at), v.timezone) === v.today;
    } else {
      extraDone = v.unlockedFixes.includes(v.cycle.focus);
    }
  }
  const phase = phaseState(v.cycle.startedOn, v.today, m.lastCheckin);
  const ws = weekStart(v.today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const checkins = new Map(m.checkins.map((c) => [c.local_date, c.kind])); // rest days show on every Action row
  const active = m.items.filter((a) => a.status === "active" && !a.locked);
  const pct = Math.min(100, Math.round((phase.displayDay / PHASE_LENGTH_DAYS) * 100));

  const frozen = new Set(m.streak.frozenDays);
  const dayState = (d: string): State => (checkins.get(d) === "rest" ? "rest" : frozen.has(d) ? "freeze" : null);

  const Box = ({ date, state, label }: { date: string; state: State; label: string }) => {
    const future = date > v.today;
    const today = date === v.today;
    const st = state ? STATE[state] : null;
    return (
      <span
        role="img"
        aria-label={`${label}: ${st ? st.word : future ? "coming up" : "open"}`}
        className={`flex aspect-square w-full items-center justify-center rounded-xl border-2 text-[0.85rem] font-semibold ${
          st ? st.cls : future ? "border-dashed border-line bg-white/40" : "border-line bg-white/80"
        } ${today ? "ring-2 ring-berry ring-offset-2 ring-offset-linen" : ""}`}
      >
        {st?.mark ?? ""}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <MomentumWelcome />
      <PageTitle eyebrow="My Momentum" title={m.streak.current > 0 ? `${m.streak.current} ${m.streak.current === 1 ? "day" : "days"} of showing up` : "Your streak starts today"}>
        {m.streak.longest > m.streak.current ? `Your best so far: ${m.streak.longest} days. 🔥` : "Every check-in counts, rest days too. 🔥"}
      </PageTitle>

      <Card>
        <div className="flex items-center gap-3">
          <FocusIcon focus={focus.key} size={40} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[1.35rem] font-semibold leading-tight">{focus.title}</p>
            <p className="text-[0.9rem] text-muted">Day {phase.displayDay} of {PHASE_LENGTH_DAYS}</p>
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-mist" aria-hidden>
          <div className="h-full rounded-full bg-gradient-to-r from-[#65d3df] via-[#9089b2] to-[#c85878]" style={{ width: `${Math.max(pct, 3)}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <GuideChip focus={v.cycle.focus} />
          <Link href="/focus" className="inline-flex min-h-10 items-center text-[0.95rem] font-medium text-berry underline underline-offset-4">About my Take Back Target</Link>
        </div>
      </Card>

      <section aria-labelledby="week-h" className="flex flex-col gap-4">
        <h2 id="week-h" className="text-[1.6rem]">This week</h2>
        <div className="grid grid-cols-7 gap-2 text-center text-[0.8rem] font-medium text-muted" aria-hidden>
          {week.map((d, i) => (
            <span key={d} className={d === v.today ? "font-semibold text-berry" : ""}>{DAY[i]}</span>
          ))}
        </div>

        {!m.items.some((a) => a.kind === "personal") && (
          <form action={createFirstAction} className="flex flex-col gap-2 rounded-3xl border border-white bg-white/80 p-5">
            <input type="hidden" name="frequency_type" value="daily" />
            <input type="hidden" name="back" value="/momentum" />
            <label htmlFor="mm-own" className="font-display text-[1.4rem] font-semibold leading-tight">Set up your first Action</label>
            <p className="text-[0.95rem] text-muted">One small thing you can do every day to {focus.wantLine}.</p>
            <input id="mm-own" name="label" required maxLength={120} placeholder={`e.g. ${focus.exampleAction}`} className="min-h-12 rounded-2xl border-2 border-line bg-white px-4 focus:border-berry" />
            <button type="submit" className="mt-2 min-h-14 w-full rounded-full bg-berry px-6 font-semibold text-white">Start my first Action</button>
          </form>
        )}

        {active.map((a) => {
          const done = new Set(a.dates);
          return (
            <div key={a.id}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="min-w-0 font-medium">
                  {a.label}{" "}
                  <Link href={`/actions/${a.id}`} aria-label={`Edit ${a.label}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full align-middle hover:bg-white">✏️</Link>
                </p>
                <p className="shrink-0 text-[0.85rem] text-muted">{a.progress.label}</p>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {week.map((d, i) => (
                  <Box key={d} date={d} state={done.has(d) ? "done" : dayState(d)} label={`${a.label}, ${DAY_NAME[i]}`} />
                ))}
              </div>
              {a.frequency_type === "weekly" && <p className="mt-1 text-[0.85rem] text-muted">{frequencyText(freqOf(a))}, any days you like. Days off never break your streak.</p>}
            </div>
          );
        })}

        {!plus &&
          Array.from({ length: Math.max(0, 2 - m.items.filter((a) => a.status === "active" && a.locked).length) }, (_, i) => (
            <LockedActionSlot key={i} n={i + 2} expert={shortName(lead)}>
              <span aria-hidden className="mt-2 grid grid-cols-7 gap-1.5">
                {week.map((d) => <span key={d} className="aspect-square rounded-md border border-dashed border-line" />)}
              </span>
            </LockedActionSlot>
          ))}


        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.85rem] text-muted" aria-label="What the colors mean">
          {(Object.keys(STATE) as (keyof typeof STATE)[]).map((k) => (
            <li key={k} className="flex items-center gap-2">
              <span aria-hidden className={`inline-flex h-5 w-5 items-center justify-center rounded-md border-2 text-[0.7rem] ${STATE[k].cls}`}>{STATE[k].mark}</span>
              {k === "done" ? "Done" : k === "freeze" ? "Streak freeze" : "Rest day"}
            </li>
          ))}
          <li className="flex items-center gap-2"><span aria-hidden className="inline-block h-5 w-5 rounded-md border-2 border-line bg-white/80" />Open</li>
        </ul>
      </section>

      {m.streak.checkedInToday && extraDone ? (
        <Card tone="sea" className="text-center">
          <p className="font-display text-[1.6rem] leading-tight">You&apos;re done for today. See you tomorrow! 💜</p>
        </Card>
      ) : m.streak.checkedInToday ? (
        plus ? (
          <ButtonLink href="/journal" className="w-full">Next step: write in my journal →</ButtonLink>
        ) : (
          <ButtonLink href={`/guide/${v.cycle.focus}`} className="w-full">Next step: watch my Momentum Guide →</ButtonLink>
        )
      ) : (
        <ButtonLink href="/today" className="w-full">Go to my next step</ButtonLink>
      )}
    </div>
  );
}
