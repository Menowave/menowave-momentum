"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleActionDone, restDayCheckin, type CheckinResult } from "@/server/actions/momentum";

function milestoneText(r: CheckinResult | null) {
  if (!r?.milestone) return null;
  return r.milestone === 1 ? "Your first check-in. You showed up for yourself. 🎉" : `${r.milestone} days of showing up. That's momentum. 🎉`;
}

/** The one big button: "I did it". Also offers the quiet rest-day option. */
export function DoneButton({ actionId, label }: { actionId: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [cheer, setCheer] = useState<string | null>(null);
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
            setCheer(milestoneText(r));
            router.refresh();
          })
        }
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-berry px-6 py-3 text-[1.05rem] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(142,47,85,0.7)] hover:bg-berry-dark disabled:opacity-60"
      >
        {pending ? "Saving…" : "I did it ✓"}
      </button>
      {error && <p role="alert" className="text-berry-dark">{error}</p>}
      {cheer && <p role="status" className="rounded-2xl bg-sea p-3 text-center font-semibold">{cheer}</p>}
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
