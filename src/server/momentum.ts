import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { addDays } from "@/lib/domain/dates";
import { computeStreak } from "@/lib/domain/streak";
import { actionProgress } from "@/lib/domain/cadence";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { templateByKey, type Frequency } from "@/content/focuses";
import type { Viewer } from "@/server/viewer";

export type ActionRow = {
  id: string;
  kind: "personal" | "expert";
  template_key: string | null;
  label: string;
  frequency_type: "daily" | "weekly";
  times_per_week: number | null;
  target_value: number | null;
  target_unit: string | null;
  status: "active" | "paused" | "archived";
  created_at: string;
};

export const freqOf = (a: Pick<ActionRow, "frequency_type" | "times_per_week">): Frequency =>
  a.frequency_type === "weekly" ? { type: "weekly", timesPerWeek: a.times_per_week ?? 1 } : { type: "daily" };

export async function loadMomentum(v: Viewer) {
  const sb = await supabaseServer();
  const since = addDays(v.today, -13);
  const [actions, logs, checkins] = await Promise.all([
    sb.from("actions").select("*").eq("user_id", v.userId).neq("status", "archived").order("kind", { ascending: false }).order("created_at"),
    sb.from("action_logs").select("action_id, local_date").eq("user_id", v.userId).gte("local_date", since),
    sb.from("checkins").select("local_date, kind").eq("user_id", v.userId).order("local_date", { ascending: false }).limit(400),
  ]);
  const plus = hasPlusFeatures(v.tier);
  const rows = (actions.data ?? []) as ActionRow[];
  const items = rows.map((a) => {
    const dates = (logs.data ?? []).filter((l) => l.action_id === a.id).map((l) => l.local_date);
    const locked = a.kind === "expert" && !plus; // downgraded: kept, read-only
    const tmpl = a.template_key ? templateByKey(a.template_key) : undefined;
    return { ...a, dates, progress: actionProgress(freqOf(a), dates, v.today), locked, howTo: tmpl?.howTo ?? null, starterDays: tmpl?.starterDays ?? null };
  });
  const checkinDates = (checkins.data ?? []).map((c) => c.local_date);
  const streak = computeStreak(checkinDates, v.today, { freezes: plus, saved: v.streakSaves });
  // Same streak without savers: tells Today whether a saver would help right now.
  const covered = streak.frozenDays;
  const totalLogs = (logs.data ?? []).length;
  return {
    items,
    streak,
    lastCheckin: checkinDates[0] ?? null,
    checkins: (checkins.data ?? []) as { local_date: string; kind: string }[],
    todayKind: (checkins.data ?? []).find((c) => c.local_date === v.today)?.kind ?? null,
    familiar: totalLogs >= 5, // after a few uses, instructions get lighter
    covered,
  };
}
