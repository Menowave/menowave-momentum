"use client";
import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setActionDay } from "@/server/actions/momentum";
import { STATE, type State } from "./day-states";


/**
 * One day box on My Momentum. Today and earlier days this week are
 * buttons: tap to check off, tap again to undo (Suzi, Dec 26 2026). Other days are display only.
 */
export function DayBox({ actionId, date, label, state, today, future, tappable }: { actionId: string; date: string; label: string; state: State; today: boolean; future: boolean; tappable: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useOptimistic<State, State>(state, (_, next) => next);
  const st = shown ? STATE[shown] : null;
  const cls = `flex aspect-square w-full items-center justify-center rounded-xl border-2 text-[0.85rem] font-semibold ${
    st ? st.cls : future ? "border-dashed border-line bg-white/40" : "border-line bg-white/80"
  } ${today ? "ring-2 ring-berry ring-offset-2 ring-offset-linen" : ""}`;
  const word = st ? st.word : future ? "coming up" : "open";

  if (!tappable) return <span role="img" aria-label={`${label}: ${word}`} className={cls}>{st?.mark ?? ""}</span>;

  const done = shown === "done";
  return (
    <span className="relative">
      <button
        type="button"
        aria-pressed={done}
        aria-label={`${label}: ${word}. ${done ? "Tap to undo" : "Tap to check off"}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            setShown(done ? null : "done");
            const r = await setActionDay(actionId, date, !done);
            if (!r.ok) setError(r.error ?? "That didn't save. Try again.");
            router.refresh();
          })
        }
        className={`${cls} cursor-pointer transition active:scale-95 ${done ? "" : "hover:border-berry"}`}
      >
        {st?.mark ?? ""}
      </button>
      {error && <span role="alert" className="absolute left-0 top-full z-10 mt-1 w-40 rounded-lg bg-white p-2 text-[0.75rem] text-ink shadow">{error}</span>}
    </span>
  );
}
