"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CALM_RESET as R } from "@/content/calm-reset";

const btn = "inline-flex min-h-14 w-full items-center justify-center rounded-full bg-berry px-6 py-3 text-[1.05rem] font-semibold text-white hover:bg-berry-dark";

/** A gentle 4-in, 6-out breathing guide: a circle that grows and shrinks, 5 rounds, can be skipped. */
function Breathe() {
  const [t, setT] = useState(0); // tenths of a second since start
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setT((x) => x + 1), 100);
    return () => clearInterval(id);
  }, [on]);
  const round = Math.floor(t / 100);
  const done = round >= 5;
  const inBreath = t % 100 < 40;
  useEffect(() => { if (done) setOn(false); }, [done]); // eslint-disable-line react-hooks/set-state-in-effect
  if (!on && !done) {
    return <button type="button" onClick={() => setOn(true)} className="mt-4 inline-flex min-h-12 items-center rounded-full border-2 border-berry px-6 font-semibold text-berry">Breathe with me</button>;
  }
  return (
    <div className="mt-5 flex flex-col items-center gap-3" aria-live="polite">
      <div aria-hidden className="h-32 w-32 rounded-full bg-teal/40" style={{ transform: `scale(${on && inBreath ? 1 : 0.55})`, transition: `transform ${inBreath ? 4 : 6}s ease-in-out` }} />
      <p className="font-display text-[1.4rem]">{done ? "Nice. Notice how you feel." : inBreath ? "Breathe in…" : "Breathe out…"}</p>
      {!done && <p className="text-[0.9rem] text-muted">Breath {round + 1} of 5</p>}
    </div>
  );
}

export function CalmReset({ back }: { back: string }) {
  const [step, setStep] = useState(-1); // -1 intro, 0..3 steps, 4 finish
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { ref.current?.focus(); window.scrollTo({ top: 0 }); }, [step]);
  const s = R.steps[step];
  return (
    <article className="flex min-h-[70vh] flex-col gap-5">
      <Link href={back} className="self-start text-[0.95rem] font-medium text-berry underline">← Back to my guide</Link>
      <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">
        {R.title} · {R.by}{s ? ` · Step ${step + 1} of 4` : ""}
      </p>
      {step === -1 && (
        <>
          <h1 ref={ref} tabIndex={-1} className="text-[2.1rem] leading-tight outline-none">{R.intro[0]}</h1>
          {R.intro.slice(1).map((p) => <p key={p} className="text-[1.1rem]">{p}</p>)}
          <p className="text-muted">About {R.minutes} minutes. Find a spot where you can sit for a moment.</p>
          <button type="button" className={btn} onClick={() => setStep(0)}>Begin my reset</button>
        </>
      )}
      {s && (
        <>
          <p aria-hidden className="font-display text-[4rem] leading-none text-teal">{s.letter}</p>
          <h1 ref={ref} tabIndex={-1} className="text-[2rem] leading-tight outline-none">{s.title}</h1>
          <p className="text-[1.15rem]">{s.text}</p>
          {s.breathe && <Breathe key={step} />}
          <button type="button" className={`${btn} mt-auto`} onClick={() => setStep(step + 1)}>{step < 3 ? "Next" : "I've done all 4"}</button>
        </>
      )}
      {step === 4 && (
        <>
          <h1 ref={ref} tabIndex={-1} className="text-[2rem] leading-tight outline-none">You did it. 🌊</h1>
          <p className="text-[1.1rem]">{R.win}</p>
          <p className="font-display text-[1.3rem]">{R.closing}</p>
          <Link href="/today" className={btn}>I&apos;m done. What&apos;s next?</Link>
          <button type="button" onClick={() => setStep(-1)} className="min-h-12 font-semibold text-berry underline">Do it again</button>
        </>
      )}
    </article>
  );
}
