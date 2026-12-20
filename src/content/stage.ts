/** "Where are you in your midlife journey?" (Suzi, Dec 20 2026). Health-related: stored only on her assessment. */
export const STAGES = [
  { key: "regular", emoji: "📅", label: "My periods are regular" },
  { key: "peri", emoji: "🌊", label: "My periods are changing or irregular" },
  { key: "post", emoji: "🌅", label: "No period for 12 months or more" },
  { key: "other", emoji: "🩺", label: "My periods stopped for another reason (like surgery or an IUD)" },
  { key: "not_sure", emoji: "🤷‍♀️", label: "Honestly? No idea." },
] as const;

export type StageKey = (typeof STAGES)[number]["key"];

export function isStageKey(v: unknown): v is StageKey {
  return typeof v === "string" && STAGES.some((s) => s.key === v);
}
