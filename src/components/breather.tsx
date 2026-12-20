"use client";
import { useEffect, useRef } from "react";
import type { Breather } from "@/content/validation";
import { Waves } from "@/components/waves";

/** A calm full-screen pause (Soft Linen): serif headline, one line, gentle light waves. */
export function BreatherScreen({ b, onNext }: { b: Breather; onNext: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <section className="relative -mx-5 flex min-h-[80vh] flex-col justify-center overflow-hidden px-7 py-10 text-center">
      <Waves className="absolute inset-x-0 bottom-0 h-40" />
      <div className="relative">
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.28em] text-rose">{b.eyebrow}</p>
        <h1 ref={ref} tabIndex={-1} className="mx-auto mt-5 max-w-md text-[2.6rem] leading-[1.05] outline-none">{b.title}</h1>
        <div aria-hidden className="mx-auto mt-6 h-px w-10 bg-pink" />
        <p className="mx-auto mt-6 max-w-md text-[1.1rem] leading-relaxed text-muted">{b.body}</p>
        <button
          type="button"
          onClick={onNext}
          className="mt-10 inline-flex min-h-14 w-full max-w-xs items-center justify-center rounded-full bg-berry px-6 py-3 text-[1.05rem] font-semibold text-white shadow-[0_14px_30px_-16px_rgba(70,63,110,0.75)] hover:bg-berry-dark"
        >
          {b.cta}
        </button>
      </div>
    </section>
  );
}
