"use client";
import { useEffect, useRef } from "react";

const SEEN_KEY = "mm.momentum-welcome";

/** First visit to My Momentum: a one-time hello (Suzi's words, Dec 23 2026). Remembered on this device. */
export function MomentumWelcome() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_KEY)) return;
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      return;
    }
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="mm-welcome-h"
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(92vw,26rem)] rounded-[2rem] border border-white bg-linen p-0 text-plum shadow-2xl backdrop:bg-plum/40 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-3 p-6 text-center">
        <p aria-hidden className="text-[2rem]">🌊</p>
        {/* Dec 30 2026 (Suzi approved): Jen's headline, no "progress tracker", send her to today's step. */}
        <h2 id="mm-welcome-h" className="text-[1.8rem] leading-tight">This is where you&apos;ll see yourself coming back.</h2>
        <p className="text-muted">Come back every day to turn learning into doing, and doing into being!</p>
        <p className="text-muted">Take a look around and get comfy. Your next step is waiting on Today.</p>
        <a href="/today" className="mt-2 inline-flex min-h-14 items-center justify-center rounded-full bg-berry px-6 font-semibold text-white">
          Go to today&apos;s step
        </a>
        <button type="button" onClick={() => ref.current?.close()} className="inline-flex min-h-12 items-center justify-center font-semibold text-berry underline">
          Look around first
        </button>
      </div>
    </dialog>
  );
}
