"use client";
import { useEffect, useState } from "react";
import { Button, Hint } from "@/components/ui";

type Entry = { id: string; entry_type: string; label: string | null; scale_value: number; occurred_at: string; note: string | null };

const pad = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const SYMPTOMS = ["Hot flash", "Night sweats", "Brain fog", "Headache", "Joint aches", "Anxiety", "Irritability", "Low mood", "Bloating", "Heart racing"];

export function JournalForm({ action, entry }: { action: (fd: FormData) => void; entry?: Entry }) {
  const [type, setType] = useState(entry?.entry_type ?? "symptom");
  const [when, setWhen] = useState("");
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    // Browser-only values (localStorage / local clock) must load after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWhen(toLocalInput(entry ? new Date(entry.occurred_at) : new Date()));
    setOffset(new Date().getTimezoneOffset());
  }, [entry]);
  const isSymptom = type === "symptom";

  return (
    <form action={action} className="mt-3 flex flex-col gap-4">
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <input type="hidden" name="tz_offset" value={offset} />
      <fieldset>
        <legend className="font-medium">What are you logging?</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[["symptom", "A symptom"], ["mood", "Mood"], ["energy", "Energy"], ["sleep", "Sleep"]].map(([v, l]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 border-line bg-white px-3 has-[:checked]:border-berry">
              <input type="radio" name="entry_type" value={v} checked={type === v} onChange={() => setType(v)} className="h-5 w-5 accent-berry" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      {isSymptom && (
        <label className="flex flex-col gap-1">
          <span className="font-medium">Symptom</span>
          <Hint>Pick one or type your own.</Hint>
          <input name="label" list="symptoms" defaultValue={entry?.label ?? ""} maxLength={80} required className="min-h-12 rounded-2xl border-2 border-line bg-white px-4" />
          <datalist id="symptoms">{SYMPTOMS.map((s) => <option key={s} value={s} />)}</datalist>
        </label>
      )}
      <fieldset>
        <legend className="font-medium">{isSymptom ? "Intensity" : "How was it?"}</legend>
        <Hint>{isSymptom ? "1 is mild, 5 is intense." : "1 is low, 5 is excellent."}</Hint>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-line bg-white font-semibold has-[:checked]:border-berry has-[:checked]:bg-berry has-[:checked]:text-white">
              <input type="radio" name="scale_value" value={n} defaultChecked={entry?.scale_value === n} required className="sr-only" />
              {n}
            </label>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[0.85rem] text-muted">
          <span>{isSymptom ? "Mild" : "Low"}</span>
          <span>{isSymptom ? "Intense" : "Excellent"}</span>
        </div>
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="font-medium">When</span>
        <input type="datetime-local" name="occurred_at" value={when} onChange={(e) => setWhen(e.target.value)} className="min-h-12 rounded-2xl border-2 border-line bg-white px-4" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Note (optional)</span>
        <textarea name="note" defaultValue={entry?.note ?? ""} maxLength={2000} rows={3} className="rounded-2xl border-2 border-line bg-white p-3" />
      </label>
      <Button type="submit">{entry ? "Save changes" : "Save entry"}</Button>
    </form>
  );
}
