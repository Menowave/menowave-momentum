"use client";
import { useOptimistic, useState, useTransition } from "react";
import { toggleActionDone, restDayCheckin, type CheckinResult } from "@/server/actions/momentum";

function Celebrate({ result, onClose }: { result: CheckinResult; onClose: () => void }) {
  if (!result.milestone) return null;
  const text =
    result.milestone === 1 ? "Your first check-in. You showed up for yourself." : `${result.milestone} days of showing up. That's momentum.`;
  return (
    <div role="status" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-3xl bg-plum p-5 text-white shadow-xl">
      <p className="font-display text-[1.2rem] font-semibold">{text}</p>
      <button onClick={onClose} className="mt-2 min-h-12 font-semibold underline">Close</button>
    </div>
  );
}

export function ActionCircle({ id, label, done }: { id: string; label: string; done: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(done);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<CheckinResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        aria-pressed={optimistic}
        aria-label={optimistic ? `Done today: ${label}. Tap to undo.` : `Mark done today: ${label}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setOptimistic(!optimistic);
            const r = await toggleActionDone(id);
            if (!r.ok) setError(r.error ?? "Something went wrong.");
            else setResult(r);
          })
        }
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] transition-colors ${
          optimistic ? "animate-pop border-teal bg-teal text-plum" : "border-lavender bg-white hover:border-berry"
        }`}
      >
        {optimistic && (
          <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        )}
      </button>
      {error && <span role="alert" className="sr-only">{error}</span>}
      {result && <Celebrate result={result} onClose={() => setResult(null)} />}
    </>
  );
}

export function RestDayButton() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<CheckinResult | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(await restDayCheckin()))}
        className="min-h-12 rounded-full border-2 border-dashed border-lavender px-5 py-3 text-left font-medium text-plum hover:border-berry"
      >
        Rest day or not scheduled? Tap here to check in. Showing up counts.
      </button>
      {result && <Celebrate result={result} onClose={() => setResult(null)} />}
    </>
  );
}
