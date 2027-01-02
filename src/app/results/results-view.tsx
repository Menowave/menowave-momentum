"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CURRENT_QUIZ } from "@/content/quiz";
import { FOCUSES, FOCUS_ORDER, type FocusKey } from "@/content/focuses";
import { expertBySlug, type Expert } from "@/content/experts";
import { needsSafetyResources, rankResponses, selectedLabels, type RankedResult } from "@/lib/domain/scoring";
import { loadDraft, saveDraft, clearDraft, type Draft } from "@/lib/draft";
import { parkQuiz, saveAssessment } from "@/server/actions/onboarding";
import { captureLead } from "@/server/actions/leads";
import { LEGAL } from "@/content/links";
import { SMS_OPTIN } from "@/content/consents";
import { Button, Hint } from "@/components/ui";
import { ExpertAvatar, TeamMosaic } from "@/components/brand";
import { FocusIcon } from "@/components/icons";
import { HelpNow } from "@/components/help-now";

function concernSentence(labels: string[]) {
  if (!labels.length) return null;
  const pick = labels.slice(0, 2).map((l) => l.charAt(0).toLowerCase() + l.slice(1));
  return `You mentioned ${pick.join(" and ")}${labels.length > 2 ? ", and more" : ""}.`;
}

export function ResultsView({ signedIn, serverRanked, firstName, hasTarget }: { signedIn: boolean; serverRanked: FocusKey[]; firstName: string | null; hasTarget: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [choice, setChoice] = useState<FocusKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [phone, setPhone] = useState("");
  const [smsOptIn, setSmsOptIn] = useState(false);

  useEffect(() => {
    const d = loadDraft();
    // Browser-only values (localStorage / local clock) must load after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(d);
    setChoice((d.focus as FocusKey) ?? null);
    if (d.finished && !d.email) router.replace("/quiz");
    // Already set up and nothing new to save (she pressed Back from Today): take her home.
    else if (hasTarget && !d.finished) router.replace("/today");
  }, [router, hasTarget]);

  if (!draft || (hasTarget && !draft.finished)) return <p className="py-10 text-center text-muted">Loading your results…</p>;

  const fromDraft = draft.finished;
  // Older drafts finished before the quiz asked for email: send her back for that one step.
  if (fromDraft && !draft.email) {
    return <p className="py-10 text-center text-muted">Loading your results…</p>;
  }
  const askPhone = fromDraft && !!draft.email && !draft.smsSaved;
  if (!fromDraft && serverRanked.length === 0) {
    return (
      <div className="py-10 text-center">
        <h1 className="text-[1.89rem]">Let&apos;s find your Take Back Target first</h1>
        <p className="mt-2 text-muted">Your results appear here after the quiz.</p>
        <Link href="/quiz" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-berry px-6 font-semibold text-white">Start the quiz</Link>
      </div>
    );
  }

  const ranked: RankedResult[] = fromDraft ? rankResponses(CURRENT_QUIZ, draft.responses) : serverRanked.map((focus) => ({ focus, score: 0, selected: [] }));
  const options: FocusKey[] = ranked.length ? ranked.map((r) => r.focus) : FOCUS_ORDER;
  const safety = fromDraft && needsSafetyResources(draft.responses);
  const name = firstName ?? draft.name ?? null;
  // The experts behind her results: each result's lead, then their supporting team.
  const team: Expert[] = [];
  for (const key of options.slice(0, 3)) {
    for (const slug of [FOCUSES[key].lead, ...FOCUSES[key].supporting]) {
      const e = expertBySlug(slug);
      if (e && slug !== "stephanie-rimka" && !team.includes(e)) team.push(e);
    }
  }
  team.splice(5);

  // Optional texts: saved only when she adds a number AND ticks the box (never required for her results).
  const saveSms = async (): Promise<Draft | null> => {
    if (!askPhone || (!phone.trim() && !smsOptIn)) return draft;
    const r = await captureLead({ firstName: draft.name, email: draft.email, phone, smsOptIn, consent: draft.consent }).catch(() => ({ ok: false as const, error: "Something went wrong. Please try again." }));
    if (!r.ok) {
      setError(r.error);
      return null;
    }
    const next = { ...draft, smsSaved: true };
    saveDraft(next);
    setDraft(next);
    return next;
  };

  const submit = () => {
    if (!choice) return setError("Choose the area that matters most to you right now.");
    setError(null);
    if (!signedIn) {
      start(async () => {
        const d = await saveSms();
        if (!d) return;
        saveDraft({ ...d, focus: choice });
        // Also park it on the server, so signing in from another browser keeps her answers.
        const id = await parkQuiz({ responses: draft.responses, focus: choice, stage: draft.stage, consent: draft.consent }).catch(() => null);
        const next = id ? `/onboarding/save?h=${id}` : "/onboarding/save";
        router.push(`/signin?next=${encodeURIComponent(next)}`);
      });
      return;
    }
    start(async () => {
      if (!(await saveSms())) return;
      const r = await saveAssessment({ responses: fromDraft ? draft.responses : null, focus: choice, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, firstName: draft.name ?? null, stage: fromDraft ? draft.stage : undefined, consent: fromDraft ? draft.consent : undefined });
      if (!r.ok) return setError(r.error);
      clearDraft();
      router.push("/today");
    });
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      {safety && <HelpNow compact />}
      {!signedIn && (
        // Dec 30 2026: Suzi's own test stopped here, thinking her results were already saved.
        <p role="status" className="rounded-2xl border-2 border-berry/30 bg-white/80 p-4 text-[1rem]">
          <strong>One step left.</strong> Your results aren&apos;t saved yet. Choose what you&apos;re taking back below, then tap <strong>Save my results</strong>.
        </p>
      )}
      <header className="relative -mx-5 overflow-hidden px-5 pb-2 pt-4 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-sea)_0%,#ffffff_70%)]" />
        <TeamMosaic experts={team} size={56} />
        <p className="mt-5 text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">Your results</p>
        <h1 className="mt-2 text-[2.12rem] leading-tight">{name ? `${name}, you're in the right place.` : "You're in the right place."}</h1>
        <p className="mx-auto mt-3 max-w-md text-[1.05rem]">
          {ranked.length
            ? "Losing words mid-sentence. A belly that showed up out of nowhere. Tired by 2 p.m., no matter how much you sleep. You're done putting up with it, so here's where to start."
            : "Your answers didn't point to one area, and that's OK. Pick what you'd most like to take back."}
        </p>
      </header>

      <fieldset>
        <legend className="mb-1 font-display text-[1.25rem] font-semibold">What are you taking back?</legend>
        <Hint>Choose what matters most to you right now.</Hint>
        <div className="mt-3 flex flex-col gap-3">
          {options.map((key, i) => {
            const f = FOCUSES[key];
            const lead = expertBySlug(f.lead)!;
            const result = ranked.find((r) => r.focus === key);
            const sentence = result && fromDraft ? concernSentence(selectedLabels(CURRENT_QUIZ, result)) : null;
            const on = choice === key;
            return (
              <label key={key} className={`block cursor-pointer rounded-3xl border-2 p-5 transition-colors ${on ? "border-berry bg-blush" : "border-line hover:border-lavender"}`}>
                <div className="flex items-start gap-3">
                  <input type="radio" name="focus" value={key} checked={on} onChange={() => setChoice(key)} className="mt-1.5 h-6 w-6 shrink-0 accent-berry" />
                  <div>
                    <div className="flex items-center gap-3">
                      <FocusIcon focus={key} size={40} />
                      {ranked.length > 0 && <p className="text-[0.85rem] font-semibold text-muted">#{i + 1} for you</p>}
                    </div>
                    <h2 className="mt-2 text-[1.47rem]">{f.title}</h2>
                    {sentence && <p className="mt-1">{sentence}</p>}
                    <p className="mt-1 text-muted">{f.outcomeCta}.</p>
                    <p className="mt-3 flex items-center gap-2 text-[0.9rem]">
                      <ExpertAvatar expert={lead} size={32} />
                      <span>Led by {lead.name}</span>
                    </p>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      {askPhone && (
        <fieldset className="rounded-3xl bg-white/70 p-5">
          <legend className="sr-only">Text messages (optional)</legend>
          <p className="font-display text-[1.25rem] font-semibold">📱 Want a nudge by text? <span className="text-[0.9rem] font-normal text-muted">(Optional)</span></p>
          <label className="mt-3 flex flex-col gap-1">
            <span className="font-medium">Mobile number</span>
            <input
              type="tel"
              name="phone"
              autoComplete="tel-national"
              inputMode="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-12 rounded-2xl border-2 border-line px-4 text-[1rem] focus:border-berry"
            />
          </label>
          <label className="mt-3 flex items-start gap-3 text-[0.9rem]">
            <input type="checkbox" name="sms_opt_in" checked={smsOptIn} onChange={(e) => setSmsOptIn(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-berry" />
            <span>
              {SMS_OPTIN.shown} See our{" "}
              <a href={LEGAL.terms} className="text-berry underline">Terms</a> and{" "}
              <a href={LEGAL.privacy} className="text-berry underline">Privacy Policy</a>.
            </span>
          </label>
        </fieldset>
      )}

      {error && signedIn && <p role="alert" className="rounded-xl bg-blush p-3 font-medium text-berry-dark">{error}</p>}

      <div className="flex flex-col gap-2">
        {signedIn ? (
          <Button onClick={submit} disabled={pending}>{pending ? "Saving…" : "This is my Take Back Target"}</Button>
        ) : (
          <Hint>Next, we&apos;ll email you a sign-in code so your results are saved. No card needed.</Hint>
        )}
        <p className="text-[0.85rem] text-muted">These results reflect what you shared. They aren&apos;t a diagnosis or a measure of severity.</p>
        <Link href="/quiz?retake=1" className="min-h-12 py-3 text-center font-medium text-berry underline" onClick={() => saveDraft({ ...draft, step: 0, finished: false })}>
          Change my answers
        </Link>
      </div>

      {!signedIn && (
        <>
          {/* Save stays on screen while she scrolls, so she can't miss the last step. */}
          <div aria-hidden className="h-36" />
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-linen/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-5 pb-3 pt-3">
              {error && <p role="alert" className="rounded-xl bg-blush p-2 text-[0.95rem] font-medium text-berry-dark">{error}</p>}
              <p className="text-center text-[0.9rem] font-medium">Not saved yet. One step left.</p>
              <Button onClick={submit} disabled={pending}>{pending ? "Saving…" : "Save my results"}</Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
