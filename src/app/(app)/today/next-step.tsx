"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleActionDone, restDayCheckin, type CheckinResult } from "@/server/actions/momentum";

import { milestoneCheer, nextLine } from "@/content/voice";

const LAST_KEY = "mm.line.actionDone";

/** Milestone line if she hit one, otherwise a rotating cheer that's never the same as last time. */
function cheerFor(r: CheckinResult): string | null {
  if (!r.done) return null;
  const m = milestoneCheer(r.milestone);
  if (m) return m;
  let last: number | null = null;
  try { const raw = localStorage.getItem(LAST_KEY); last = raw === null ? null : Number(raw); } catch {}
  const { line, index } = nextLine("actionDone", last);
  try { localStorage.setItem(LAST_KEY, String(index)); } catch {}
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
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-berry px-6 py-3 text-[1.05rem] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(142,47,85,0.7)] hover:bg-berry-dark disabled:opacity-60"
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
