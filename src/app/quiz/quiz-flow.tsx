"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CURRENT_QUIZ, SAFETY_ITEM_IDS } from "@/content/quiz";
import type { CategoryAnswer } from "@/lib/domain/scoring";
import { loadDraft, saveDraft, type Draft } from "@/lib/draft";
import { Button, Hint } from "@/components/ui";
import { FocusIcon } from "@/components/icons";
import { BreatherScreen } from "@/components/breather";
import { STAGES, type StageKey } from "@/content/stage";
import { HelpNow } from "@/components/help-now";
import { BREATHERS, breatherAfter, breatherFor } from "@/content/validation";
import { HEALTH_CONSENT_VERSION, LEGAL } from "@/content/links";
import { EMAIL_OPTIN, EMAIL_RE } from "@/content/consents";
import { captureLead } from "@/server/actions/leads";
import { countQuizStart } from "@/server/actions/quiz-start";

const EXCLUSIVE: { status: "none" | "not_applicable" | "prefer_not"; label: string }[] = [
  { status: "none", label: "None of these" },
  { status: "not_applicable", label: "Not applicable to me" },
  { status: "prefer_not", label: "Prefer not to answer" },
];

export function QuizFlow({ showSample, accountEmail }: { showSample: boolean; accountEmail: string | null }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [breather, setBreather] = useState<number | null>(null);
  const total = CURRENT_QUIZ.categories.length;

  useEffect(() => {
    const d = loadDraft();
    // Browser-only values (localStorage / local clock) must load after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft({ ...d, step: Math.min(d.step, total - 1) });
  }, [total]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [draft?.step]);

  if (!draft) return <p className="py-10 text-center text-muted">Loading your quiz…</p>;

  // Required health-data consent before any quiz question (Suzi, Dec 21 2026). Older drafts without it ask again.
  if (!draft.consent || draft.consent.version !== HEALTH_CONSENT_VERSION || !draft.name) {
    return (
      <NameStep
        initialName={draft.name ?? ""}
        onDone={(name) => {
          const next = { ...draft, name, consent: { at: new Date().toISOString(), version: HEALTH_CONSENT_VERSION }, counted: true };
          // Anonymous daily count of quiz starts, once per quiz (Jan 1 2027).
          if (!draft.counted && !draft.finished) void countQuizStart().catch(() => {});
          setDraft(next);
          saveDraft(next);
          if (next.finished) router.push("/results");
        }}
      />
    );
  }
  // Name, email and the required box are asked for in the quiz; marketing boxes are optional (Suzi, Dec 21 2026).
  if (draft.finished && !draft.email) {
    return (
      <EmailStep
        name={draft.name ?? ""}
        initialEmail={accountEmail ?? ""}
        consent={draft.consent}
        onDone={(email, emailOptIn) => {
          const next = { ...draft, email, emailOptIn };
          setDraft(next);
          saveDraft(next);
          router.push("/results");
        }}
      />
    );
  }
  if (draft.step === 0 && draft.stage === undefined && !draft.finished) {
    return <StageStep name={draft.name ?? null} onDone={(stage) => { const next = { ...draft, stage }; setDraft(next); saveDraft(next); window.scrollTo({ top: 0 }); }} />;
  }

  if (breather !== null) {
    return <BreatherScreen b={breatherFor(BREATHERS[breather], (id) => Object.values(draft.responses).some((a) => a?.status === "answered" && a.selected.includes(id)))} onNext={() => { setBreather(null); window.scrollTo({ top: 0 }); }} />;
  }

  const category = CURRENT_QUIZ.categories[draft.step];
  const answer: CategoryAnswer = draft.responses[category.key] ?? { status: "not_answered" };
  const selected = answer.status === "answered" ? answer.selected : [];

  const update = (next: Draft) => {
    setDraft(next);
    saveDraft(next);
  };
  const setAnswer = (a: CategoryAnswer) => update({ ...draft, responses: { ...draft.responses, [category.key]: a } });

  const toggleItem = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    setAnswer(next.length ? { status: "answered", selected: next } : { status: "not_answered" });
  };

  const go = (delta: number) => {
    const step = draft.step + delta;
    if (step < 0) return router.push("/");
    if (step >= total) {
      update({ ...draft, finished: true });
      window.scrollTo({ top: 0 });
      return draft.email ? router.push("/results") : undefined;
    }
    update({ ...draft, step });
    if (delta > 0) setBreather(breatherAfter(draft.step + 1, total));
    window.scrollTo({ top: 0 });
  };

  const fillSample = () => {
    const responses: Draft["responses"] = {};
    CURRENT_QUIZ.categories.forEach((c, i) => {
      const n = [3, 1, 4, 2, 0, 3, 1, 2, 0][i];
      responses[c.key] = n ? { status: "answered", selected: c.items.slice(0, n).map((x) => x.id) } : { status: "none" };
    });
    update({ ...draft, step: total - 1, responses, focus: null, finished: true });
    if (draft.email) router.push("/results");
  };

  const answered = answer.status !== "not_answered";

  return (
    <div className="pt-2">
      <div className="mb-5">
        <p className="mb-2 text-[0.9rem] text-muted">
          Question {draft.step + 1} of {total}
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={draft.step + 1} aria-label="Quiz progress">
          <div className="h-full rounded-full bg-teal transition-all" style={{ width: `${((draft.step + 1) / total) * 100}%` }} />
        </div>
      </div>

      <fieldset>
        <legend className="w-full">
          <FocusIcon focus={category.key} size={48} />
          <h1 ref={headingRef} tabIndex={-1} className="mt-3 text-[1.89rem] outline-none">
            {category.question}
          </h1>
          <div className="mt-2">
            <Hint>Tap all that apply.</Hint>
          </div>
        </legend>

        <ul className="mt-4 flex flex-col gap-2">
          {category.items.map((item) => {
            const on = selected.includes(item.id);
            return (
              <li key={item.id}>
                <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-colors ${on ? "border-berry bg-blush" : "border-line bg-white hover:border-lavender"}`}>
                  <input type="checkbox" className="h-6 w-6 shrink-0 accent-berry" checked={on} onChange={() => toggleItem(item.id)} />
                  <span className="text-[1.02rem]">{item.label}</span>
                </label>
                {/* Crisis help right away, in case she leaves before her results (Suzi approved, Dec 30 2026). */}
                {on && SAFETY_ITEM_IDS.has(item.id) && <div className="mt-2"><HelpNow compact /></div>}
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-col gap-2" role="group" aria-label="Or choose one">
          <Hint>Or choose one:</Hint>
          {EXCLUSIVE.map((opt) => {
            const on = answer.status === opt.status;
            return (
              <label key={opt.status} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-2 ${on ? "border-plum bg-mist" : "border-line"}`}>
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-plum"
                  checked={on}
                  onChange={() => setAnswer(on ? { status: "not_answered" } : { status: opt.status })}
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="sticky bottom-0 -mx-5 mt-6 flex gap-3 bg-linen/85 px-5 py-4 backdrop-blur-md">
        <Button variant="secondary" onClick={() => go(-1)} className="flex-1">
          Back
        </Button>
        <Button onClick={() => go(1)} className="flex-[2]">
          {draft.step === total - 1 ? "See my results" : answered ? "Next" : "Skip for now"}
        </Button>
      </div>
      <p className="mt-2 text-center text-[0.85rem] text-muted">Your answers save on this device as you go.</p>
      {showSample && (
        <div className="mt-6 rounded-2xl border border-dashed border-lavender p-4 text-center">
          <p className="text-[0.9rem]">Testing the beta? Skip ahead with made-up answers.</p>
          <Button variant="ghost" onClick={fillSample} className="mt-1">
            Use sample answers
          </Button>
        </div>
      )}
    </div>
  );
}

function StageStep({ name, onDone }: { name: string | null; onDone: (stage: StageKey | null) => void }) {
  return (
    <div className="flex flex-col gap-5 pt-6">
      <p aria-hidden className="text-[2rem]">🧭</p>
      <h1 className="text-[2.01rem]">{name ? `${name}, where` : "Where"} are you in your midlife journey?</h1>
      <p className="text-muted">There&apos;s no wrong answer. &ldquo;No idea&rdquo; is one of the most common ones.</p>
      <div className="flex flex-col gap-3">
        {STAGES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => onDone(s.key)}
            className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-white px-4 py-3 text-left font-medium hover:border-berry focus-visible:border-berry"
          >
            <span aria-hidden className="text-[1.4rem]">{s.emoji}</span>
            {s.label}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => onDone(null)} className="min-h-12 text-[0.95rem] font-medium text-berry underline">
        Skip this one
      </button>
    </div>
  );
}

function NameStep({ onDone, initialName }: { onDone: (name: string) => void; initialName: string }) {
  const [name, setName] = useState(initialName);
  const [agreed, setAgreed] = useState(false);
  // Survive a trip to the Privacy Policy and back (the page reloads in some in-app browsers).
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("mm.namestep") ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.name && !initialName) setName(saved.name);
      if (saved?.agreed) setAgreed(true);
    } catch {}
  }, [initialName]);
  useEffect(() => {
    try {
      sessionStorage.setItem("mm.namestep", JSON.stringify({ name, agreed }));
    } catch {}
  }, [name, agreed]);
  return (
    <form
      className="flex flex-col gap-5 pt-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onDone(name.trim().slice(0, 40));
      }}
    >
      <p aria-hidden className="text-[2rem]">👋</p>
      <h1 className="text-[2.01rem]">First, what should we call you?</h1>
      <p className="text-muted">Just your first name, so your results feel like yours.</p>
      <label className="flex flex-col gap-1">
        <span className="font-medium">First name</span>
        <input
          name="first_name"
          autoComplete="given-name"
          required
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-12 rounded-2xl border-2 border-line px-4 text-[1rem] focus:border-berry"
        />
      </label>
      <label className="flex items-start gap-3 rounded-2xl bg-white/70 p-4 text-[0.95rem]">
        <input type="checkbox" name="health_consent" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-berry" />
        <span>
          I agree to the{" "}
          <a href={LEGAL.healthNotice} className="font-medium text-berry underline">Consumer Health Data Privacy Notice</a>
          , the <a href={LEGAL.privacy} className="font-medium text-berry underline">Privacy Policy</a> and the{" "}
          <a href={LEGAL.terms} className="font-medium text-berry underline">Terms</a>.
        </span>
      </label>
      <Button type="submit" disabled={!agreed || !name.trim()}>Start my quiz</Button>
    </form>
  );
}

function EmailStep({ name, initialEmail, consent, onDone }: { name: string; initialEmail: string; consent: Draft["consent"]; onDone: (email: string, emailOptIn: boolean) => void }) {
  const [email, setEmail] = useState(initialEmail);
  const [optIn, setOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-5 pt-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const clean = email.trim();
        if (!EMAIL_RE.test(clean)) return setError("Please enter a valid email address.");
        setError(null);
        start(async () => {
          const r = await captureLead({ firstName: name, email: clean, emailOptIn: optIn, consent }).catch(() => ({ ok: false as const, error: "Something went wrong. Please try again." }));
          if (!r.ok) return setError(r.error);
          onDone(clean, optIn);
        });
      }}
    >
      <p aria-hidden className="text-[2rem]">💌</p>
      <h1 className="text-[2.01rem]">{name ? `${name}, where` : "Where"} should we save your results?</h1>
      <p className="text-muted">Your email also becomes your account, so your results are saved. No password, no card.</p>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={200}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-12 rounded-2xl border-2 border-line px-4 text-[1rem] focus:border-berry"
        />
      </label>
      <label className="flex items-start gap-3 rounded-2xl bg-white/70 p-4 text-[0.95rem]">
        <input type="checkbox" name="email_opt_in" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-berry" />
        <span>{EMAIL_OPTIN.text} <span className="text-muted">(Optional)</span></span>
      </label>
      {error && <p role="alert" className="rounded-xl bg-blush p-3 font-medium text-berry-dark">{error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "One moment…" : "See my results"}</Button>
      <p className="text-center text-[0.85rem] text-muted">We never email your quiz answers.</p>
    </form>
  );
}
