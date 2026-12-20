"use client";
import { useEffect, useRef } from "react";
import type { Breather } from "@/content/validation";

const BG: Record<Breather["tone"], string> = {
  sea: "from-sea via-white to-mist",
  mist: "from-mist via-white to-sea",
  blush: "from-blush via-white to-mist",
};

/** A calm full-screen pause with slow-moving waves. Motion is off when she prefers reduced motion. */
export function BreatherScreen({ b, onNext }: { b: Breather; onNext: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <section className={`relative -mx-5 flex min-h-[78vh] flex-col justify-center overflow-hidden bg-gradient-to-b px-6 py-10 text-center ${BG[b.tone]}`}>
      <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-70">
        <path className="motion-safe:animate-[drift_9s_ease-in-out_infinite]" d="M0 70 C 60 40, 140 100, 200 70 S 340 40, 400 70 V120 H0Z" fill="#65D3DF" fillOpacity="0.25" />
        <path className="motion-safe:animate-[drift_12s_ease-in-out_infinite_reverse]" d="M0 85 C 80 60, 150 110, 220 85 S 340 60, 400 85 V120 H0Z" fill="#9089B2" fillOpacity="0.22" />
        <path className="motion-safe:animate-[drift_15s_ease-in-out_infinite]" d="M0 100 C 70 85, 160 115, 240 100 S 350 85, 400 100 V120 H0Z" fill="#C85878" fillOpacity="0.18" />
      </svg>
      <div className="relative">
        <p className="text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-berry">{b.eyebrow}</p>
        <h1 ref={ref} tabIndex={-1} className="mx-auto mt-4 max-w-md text-[1.75rem] leading-tight outline-none">{b.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-[1.08rem] text-plum/85">{b.body}</p>
        <button
          type="button"
          onClick={onNext}
          className="mt-8 inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-full bg-berry px-6 py-3 font-semibold text-white shadow-[0_10px_24px_-12px_rgba(142,47,85,0.7)] hover:bg-berry-dark"
        >
          Keep going
        </button>
      </div>
    </section>
  );
}
