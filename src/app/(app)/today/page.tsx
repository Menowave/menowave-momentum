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
import { ButtonLink, Card, Lock } from "@/components/ui";
import { ActionCircle } from "./checkin";
import { Waves } from "@/components/waves";
import { LockedActionSlot } from "@/components/locked-action";
import { CheerToast, DoneButton, RestDayLink } from "./next-step";
import { PlusIntent } from "./plus-intent";
import { GuideChip } from "@/components/guide-chip";
import { INTENT_COOKIE } from "@/content/intent";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ensureStarterActions } from "@/server/starter";
import { betaToday, keepPlusPrompt } from "@/server/beta";
import { createFirstAction, saveMyStreak } from "@/server/actions/momentum";
import { lineForDay, BACK_AFTER_DAYS } from "@/content/voice";
import { daysBetween } from "@/lib/domain/dates";
import { saverOffer, TINY_THINGS } from "@/content/streak-saver";

export const metadata: Metadata = { title: "Today" };

function greeting(hour: number) {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function Today({ searchParams }: PageProps<"/today">) {
  const v = await requireOnboarded();
  if (await ensureStarterActions(v)) redirect("/today"); // first visit for this target: Actions are set up for her
  const beta = await betaToday(v); // private beta: Free first, Plus from day 4, check-ins on days 3 and 7
  if (beta.reload) redirect("/today");
  const surveys = beta.surveys;
  const keepPlus = keepPlusPrompt(v.memberships);
  const m = await loadMomentum(v);
  const focus = FOCUSES[v.cycle.focus];
  const lead = expertBySlug(focus.lead)!;
  const plus = hasPlusFeatures(v.tier);
  const phase = phaseState(v.cycle.startedOn, v.today, m.lastCheckin);
  const active = m.items.filter((a) => a.status === "active");
  const paused = m.items.filter((a) => a.status === "paused");
  const jar = await cookies();
  const fixSeen = jar.get(`mm_fix_seen_${focus.key}`)?.value === "1";
  const doable = active.filter((a) => !a.locked);
  const due = doable.filter((a) => !a.progress.doneToday && !(a.frequency_type === "weekly" && a.progress.weeklyGoalMet));
  const restedToday = m.todayKind === "rest";
  const needsOwn = !m.items.some((a) => a.kind === "personal"); // her own Action is a guided step, never skipped
  const next = !fixSeen ? "fix" : needsOwn ? "write" : due.length && !restedToday ? "action" : "done";
  const steps = (fixSeen ? 0 : 1) + (needsOwn ? 1 : 0) + doable.length;
  const stepNo = next === "fix" ? 1 : next === "write" ? (fixSeen ? 1 : 2) : (fixSeen ? 0 : 1) + (doable.length - due.length) + 1;
  const action = due[0];
  const back = !!m.lastCheckin && !m.streak.checkedInToday && daysBetween(m.lastCheckin, v.today) >= BACK_AFTER_DAYS;
  // Streak saver (Dec 28 2026): missed 1-3 days? One tiny thing now keeps her streak. Free and Plus.
  const lastBefore = m.checkins.find((c) => c.local_date < v.today)?.local_date ?? null;
  const saver = saverOffer({ lastCheckin: lastBefore, today: v.today, covered: m.covered, saves: v.streakSaves });
  const sp = await searchParams;
  const tinyIdx = Math.abs(Number(sp.tiny ?? 0) || 0) % TINY_THINGS.length;
  const justSaved = sp.saved === "1";

  const plusIntent = jar.get(INTENT_COOKIE)?.value === "plus";

  return (
    <div className="flex flex-col gap-5">
      {plusIntent && <PlusIntent go={!plus} />}
      <header>
        <h1 className="text-[2.12rem]">
          {greeting(localHour(new Date(), v.timezone))}
          {v.firstName ? `, ${v.firstName}` : ""}.
        </h1>
        <p className="mt-2 flex items-center gap-2 text-muted">
          <FocusIcon focus={focus.key} size={32} />
          <span>{focus.title} · Day {phase.displayDay} of {PHASE_LENGTH_DAYS}</span>
        </p>
        {next !== "fix" && <div className="mt-3"><GuideChip focus={focus.key} /></div>}
        {back && !saver && (
          <div className="mt-3 rounded-2xl bg-blush p-3">
            <p className="font-medium">{lineForDay("backAfterGap", v.today)}</p>
            <ButtonLink href="/momentum" variant="secondary" className="mt-3 w-full">Fill in days I missed →</ButtonLink>
          </div>
        )}
      </header>

      {justSaved && <p role="status" className="rounded-2xl bg-sea p-4 text-center font-semibold">Your streak is safe. 🔥 Nice to have you back.</p>}

      {saver && (
        <section aria-labelledby="saver-h" className="rounded-[2rem] border border-white bg-blush/70 p-6">
          <h2 id="saver-h" className="text-[1.6rem] leading-snug">{lineForDay("backAfterGap", v.today)}</h2>
          <p className="mt-2 font-medium">Keep your streak: do this one tiny thing now.</p>
          <p className="mt-4 rounded-2xl bg-white/90 p-4 text-center font-display text-[1.35rem] font-semibold leading-snug">{TINY_THINGS[tinyIdx]}</p>
          <form action={saveMyStreak} className="mt-4">
            <button type="submit" className="min-h-14 w-full rounded-full bg-berry px-6 text-[1.05rem] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(90,82,135,0.7)]">Done! Keep my streak ✓</button>
          </form>
          <Link href={`/today?tiny=${tinyIdx + 1}`} className="mt-2 flex min-h-12 items-center justify-center font-semibold text-berry underline">Give me a different one</Link>
          <ButtonLink href="/momentum" variant="secondary" className="mt-1 w-full">Fill in days I missed →</ButtonLink>
        </section>
      )}

      {phase.reachedSixty && (
        <Card tone="sea">
          <p className="font-semibold">{phase.day} days of showing up for yourself. 🎉</p>
          <Link href="/focus/change" className="mt-1 inline-block min-h-12 py-3 font-semibold text-berry underline">Choose my next Take Back Target</Link>
        </Card>
      )}

      {keepPlus && (
        <Link href="/upgrade?from=beta" className="flex items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-[#3fb6c4] to-[#1d8a96] px-5 py-4 font-semibold text-white">
          <span>
            {keepPlus.state === "active" ? `Your free Plus runs through ${keepPlus.untilLabel}` : "Your free Plus has ended"}
            <span className="block text-[0.85rem] font-normal opacity-95">
              {keepPlus.state === "active" ? "Keep Plus for $9.99 a month, and you won't be charged until then." : "Keep Plus for $9.99 a month to get your Aligned Actions back."}
            </span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}

      {surveys.map((survey) => {
        // New testers (Dec 27) see both at once, so each says what it's for. Earlier testers keep the day labels.
        const [title, sub] = beta.upfront
          ? survey === "day3"
            ? ["Survey 1: your first impressions", "About the free version. Answering it turns on Plus, free through Jan 31."]
            : ["Survey 2: after you've tried Plus", "Best after a day or two with Plus. Open it whenever you're ready."]
          : [survey === "day3" ? "Day 3 check-in: how's it going?" : "Day 5 check-in: 3 minutes, last one!", "A few quick questions for our beta testers"];
        return (
          <Link key={survey} href={`/feedback/${survey}`} className="flex items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-[#d87b95] to-[#b0476b] px-5 py-4 font-semibold text-white shadow-[0_14px_30px_-16px_rgba(176,71,107,0.7)]">
            <span>{title}<span className="block text-[0.85rem] font-normal opacity-95">{sub}</span></span>
            <span aria-hidden>→</span>
          </Link>
        );
      })}

      <CheerToast />

      <section aria-labelledby="next-h" className="relative overflow-hidden rounded-[2rem] border border-white bg-white/80 p-6 pb-10 shadow-[0_20px_40px_-28px_rgba(47,36,64,0.5)] backdrop-blur-sm [&>*:not(svg)]:relative">
        <Waves className="absolute inset-x-0 bottom-0 h-12 opacity-80" />
        {next !== "done" && (
          <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">
            Your next step{steps > 1 ? ` · ${Math.min(stepNo, steps)} of ${steps} today` : ""}
          </p>
        )}
        {next === "fix" && (
          <>
            <h2 id="next-h" className="mt-2 text-[1.71rem] leading-snug">{fixVerb(focus.fix)} your Momentum Guide: {focus.fix.title}</h2>
            <p className="mt-2 text-muted">Give yourself a few minutes here today, and you&apos;ll have done one thing for the real you.</p>
            <ButtonLink href={`/guide/${focus.key}`} className="mt-5 w-full">{fixVerb(focus.fix)} it now</ButtonLink>
          </>
        )}
        {next === "write" && (
          <>
            <h2 id="next-h" className="mt-2 text-[1.71rem] leading-snug">
              {plus ? "Now add one Action that's all yours." : "Now let's build some momentum."}
            </h2>
            <p className="mt-2">
              {plus
                ? `Sometimes you want someone to just tell you what to do. Other times you need to trust yourself. Your plan has both: 2 Aligned Actions designed by ${shortName(lead)}, plus 1 of your own.`
                : `One small thing a day to ${focus.wantLine}. Tap to start.`}
            </p>
            {/* One big tap for women who don't want to decide (testers, Dec 28 2026); writing her own stays one step below. */}
            <form action={createFirstAction} className="mt-4">
              <input type="hidden" name="frequency_type" value="daily" />
              <input type="hidden" name="label" value={focus.exampleAction} />
              <button type="submit" className="min-h-14 w-full rounded-full bg-berry px-6 py-3 text-[1.05rem] font-semibold leading-snug text-white shadow-[0_10px_24px_-12px_rgba(90,82,135,0.7)]">
                {plus ? "Use this one" : "Start with this one"}: {focus.exampleAction}
              </button>
            </form>
            <form action={createFirstAction} className="mt-5 flex flex-col gap-2">
              <input type="hidden" name="frequency_type" value="daily" />
              <label htmlFor="own-label" className="font-medium">Or write my own</label>
              <input id="own-label" name="label" required maxLength={120} placeholder="Something small I can do every day" className="min-h-12 rounded-2xl border-2 border-line bg-white px-4 focus:border-berry" />
              <button type="submit" className="mt-2 min-h-12 w-full rounded-full border-2 border-berry bg-white px-6 font-semibold text-berry">
                {plus ? "Add my Action" : "Start my first Action"}
              </button>
            </form>
          </>
        )}
        {next === "action" && action && (
          <>
            <h2 id="next-h" className="mt-2 text-[1.71rem] leading-snug">
              {action.label}
              {action.target_value ? ` · ${Number(action.target_value).toLocaleString()} ${action.target_unit ?? ""}` : ""}
            </h2>
            {action.howTo && <p className="mt-2 text-muted">{action.howTo}</p>}
            {action.kind === "expert" && (
              <p className="mt-2 text-[0.9rem] text-muted">
                From {shortName(lead)}. Not quite right for you?{" "}
                <Link href={`/actions/${action.id}`} className="font-semibold text-berry underline">✏️ Make it yours</Link>
              </p>
            )}
            <p className="mt-2 text-[0.95rem] text-muted">When you&apos;ve done it, tap the button.</p>
            <div className="mt-5"><DoneButton actionId={action.id} label={action.label} /></div>
            {!m.streak.checkedInToday && <div className="mt-1"><RestDayLink /></div>}
          </>
        )}
        {next === "done" && (
          <>
            <p aria-hidden className="text-[2rem]">🎉</p>
            <h2 id="next-h" className="mt-1 text-[1.71rem]">{lineForDay("doneForToday", v.today)}</h2>
            <p className="mt-2 text-muted">{restedToday ? lineForDay("restDay", v.today, 1) : "Trust in yourself isn't a feeling you wait for. It's a rep, and you just did one! See you tomorrow."}</p>
            <ButtonLink href="/momentum" className="mt-5 w-full">Next step: see my progress →</ButtonLink>
            {plus && <Link href="/journal" className="mt-3 inline-flex min-h-12 items-center font-semibold text-berry underline">Want to jot down how you feel? (optional)</Link>}
          </>
        )}
      </section>

      {!plus && next === "write" && (
        <Card tone="mist">
          <p className="font-semibold">Not sure what to pick? We&apos;ve got you. 🙋‍♀️</p>
          <p className="mt-1 text-muted">
            Decision fatigue is real. With Plus, {shortName(lead)} adds 2 Aligned Actions to yours, so you get a full 3-Action plan for your Take Back Target. No guessing required.
          </p>
          <Link href="/upgrade?from=write" className="mt-1 inline-flex min-h-12 items-center font-semibold text-berry underline">Get my 3-Action plan · $9.99/mo</Link>
        </Card>
      )}

      <p className="text-center text-[0.95rem] text-muted">
        {m.streak.current > 0 ? `🔥 ${m.streak.current} ${m.streak.current === 1 ? "day" : "days"} of showing up` : "🔥 Your streak starts today"}
        {plus && m.streak.freezesBanked > 0 ? " · 1 freeze saved" : ""}
      </p>

      <details className="group rounded-[1.5rem] border border-line/70 bg-white p-4">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between font-semibold">
          See all my Actions
          <span aria-hidden className="text-muted transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          {plus && <p className="text-[0.95rem] text-muted">2 Aligned Actions from {shortName(lead)} + 1 of your own. Don&apos;t love one? Tap ✏️ Edit and make it exactly what you need.</p>}
          {active.map((a) => (
            <div key={a.id} className={`flex items-center gap-4 rounded-3xl border p-4 ${a.locked ? "border-dashed border-line bg-mist/50" : "border-line"}`}>
              {a.locked ? (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-line text-muted"><Lock /></span>
              ) : (
                <ActionCircle id={a.id} label={a.label} done={a.progress.doneToday} />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{a.label}</p>
                <p className="text-[0.9rem] text-muted">{frequencyText(freqOf(a))} · {a.progress.label}</p>
                {a.locked ? (
                  <Link href="/upgrade" className="text-[0.9rem] font-semibold text-berry underline">Part of Plus. Your history is saved.</Link>
                ) : (
                  <Link href={`/actions/${a.id}`} className="inline-flex min-h-10 items-center text-[0.9rem] font-semibold text-berry underline">✏️ Edit</Link>
                )}
              </div>
            </div>
          ))}
          {/* Plus says "+ 1 of your own": until she adds it, show where it comes from (Dec 30 2026). */}
          {plus && needsOwn && (
            <div className="flex items-center gap-4 rounded-3xl border border-dashed border-line bg-mist/50 p-4">
              <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-line text-[1.4rem] text-muted">+</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">Your own Action</p>
                <p className="text-[0.9rem] text-muted">{fixSeen ? "Add it in your next step above." : "Comes right after your Momentum Guide."}</p>
              </div>
            </div>
          )}
          {!plus &&
            Array.from({ length: Math.max(0, 2 - active.filter((a) => a.locked).length) }, (_, i) => (
              <LockedActionSlot key={i} n={i + 2} expert={shortName(lead)} />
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
          <Link href={`/guide/${focus.key}`} className="min-h-10 py-2 font-medium text-berry underline">{fixVerb(focus.fix)} my Momentum Guide again</Link>
          {!plus && (
            <Link href="/upgrade?from=actions" className="min-h-10 py-2 font-medium text-berry underline">
              Get my 3-Action plan with Plus
            </Link>
          )}
        </div>
      </details>
    </div>
  );
}
