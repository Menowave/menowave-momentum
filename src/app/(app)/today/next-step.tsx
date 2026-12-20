"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleActionDone, restDayCheckin, type CheckinResult } from "@/server/actions/momentum";

import { isJokeDay, milestoneCheer, nextLine } from "@/content/voice";

const LAST_KEY = "mm.line.actionDone";
const JOKE_KEY = "mm.joke.date";

/** Milestone line if she hit one, otherwise a rotating cheer that's never the same as last time. */
function cheerFor(r: CheckinResult): string | null {
  if (!r.done) return null;
  const m = milestoneCheer(r.milestone);
  if (m) return m;
  // Mostly plain cheers; one joke on a "joke day" (about one day in three), never more (Suzi, Dec 20 2026).
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let joke = false;
  try { joke = isJokeDay(today) && localStorage.getItem(JOKE_KEY) !== today; } catch {}
  const key = joke ? `${LAST_KEY}.joke` : LAST_KEY;
  let last: number | null = null;
  try { const raw = localStorage.getItem(key); last = raw === null ? null : Number(raw); } catch {}
  const { line, index } = nextLine("actionDone", last, Math.random, joke);
  try {
    localStorage.setItem(key, String(index));
    if (joke) localStorage.setItem(JOKE_KEY, today);
  } catch {}
  return line;
}

const CHEER_EVENT = "mm:cheer";

/**
 * Shows the cheer after "I did it". Lives at a stable spot on Today so it survives the refresh that
 * swaps the next-step card (otherwise the celebration could vanish the instant it appears).
 */
export function CheerToast() {
  const [cheer, setCheer] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setCheer((e as CustomEvent<string>).detail);
    window.addEventListener(CHEER_EVENT, on);
    return () => window.removeEventListener(CHEER_EVENT, on);
  }, []);
  useEffect(() => {
    if (!cheer) return;
    const t = setTimeout(() => setCheer(null), 9000);
    return () => clearTimeout(t);
  }, [cheer]);
  return (
    <div role="status" aria-live="polite">
      {cheer && <p className="rounded-2xl bg-sea p-4 text-center text-[1.05rem] font-semibold shadow-[0_8px_24px_-16px_rgba(43,38,54,0.5)]">{cheer}</p>}
    </div>
  );
}

/** The one big button: "I did it". Also offers the quiet rest-day option. */
export function DoneButton({ actionId, label }: { actionId: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={pending}
        aria-label={`I did it: ${label}`}
        onClick={() =>
          start(async () => {
            const r = await toggleActionDone(actionId);
            if (!r.ok) return setError(r.error ?? "Something went wrong. Please try again.");
            const line = cheerFor(r);
            if (line) window.dispatchEvent(new CustomEvent(CHEER_EVENT, { detail: line }));
            router.refresh();
          })
        }
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-berry px-6 py-3 text-[1.05rem] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(90,82,135,0.7)] hover:bg-berry-dark disabled:opacity-60"
      >
        {pending ? "Saving…" : "I did it ✓"}
      </button>
      {error && <p role="alert" className="text-berry-dark">{error}</p>}
    </div>
  );
}

export function RestDayLink() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => { await restDayCheckin(); router.refresh(); })}
      className="min-h-12 w-full text-center text-[0.95rem] font-medium text-berry underline underline-offset-4"
    >
      {pending ? "Saving…" : "Resting today? Tap here. Showing up still counts."}
    </button>
  );
}
