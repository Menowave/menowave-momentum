import type { Frequency } from "@/content/focuses";

/** Shared, editable Action fields: label, frequency, optional target. Plain form controls (no JS needed). */
export function ActionFields({
  prefix = "",
  label,
  frequency,
  target,
  labelHint,
  placeholder,
  suggestedRange,
}: {
  prefix?: string;
  label: string;
  frequency: Frequency;
  target?: { value: number | null; unit: string | null };
  labelHint?: string;
  placeholder?: string;
  suggestedRange?: string;
}) {
  const id = (s: string) => `${prefix}${s}`;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="font-medium">Action</span>
        {labelHint && <span className="text-[0.9rem] text-muted">{labelHint}</span>}
        {/* Wraps so long Actions and examples are fully visible on a phone (Dec 30 2026). */}
        <textarea name={id("label")} defaultValue={label} placeholder={placeholder} maxLength={120} required rows={2} className="min-h-12 resize-none rounded-2xl border-2 border-line px-4 py-3 leading-snug [field-sizing:content] focus:border-berry" />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-medium">How often?</legend>
        <div className="flex flex-wrap gap-3">
          <label className="flex min-h-12 items-center gap-2 rounded-2xl border-2 border-line px-4">
            <input type="radio" name={id("frequency_type")} value="daily" defaultChecked={frequency.type === "daily"} className="h-5 w-5 accent-berry" />
            Every day
          </label>
          <label className="flex min-h-12 flex-wrap items-center gap-2 rounded-2xl border-2 border-line px-4">
            <input type="radio" name={id("frequency_type")} value="weekly" defaultChecked={frequency.type === "weekly"} className="h-5 w-5 accent-berry" />
            <span>Days per week:</span>
            <select name={id("times_per_week")} defaultValue={frequency.type === "weekly" ? frequency.timesPerWeek : 3} className="min-h-10 rounded-xl border border-line bg-white px-2" aria-label="Days per week">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        {suggestedRange && <span className="text-[0.9rem] text-muted">{suggestedRange}</span>}
      </fieldset>
      <fieldset className="flex flex-col gap-1">
        <legend className="font-medium">Goal (optional)</legend>
        <div className="flex gap-3">
          <input name={id("target_value")} inputMode="numeric" defaultValue={target?.value ?? ""} placeholder="e.g. 5000" aria-label="Goal amount" className="min-h-12 w-28 min-w-0 rounded-2xl border-2 border-line px-4" />
          <input name={id("target_unit")} defaultValue={target?.unit ?? ""} placeholder="e.g. steps" aria-label="Goal unit" maxLength={30} className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-line px-4" />
        </div>
      </fieldset>
    </div>
  );
}
