import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { FOCUSES, type ActionTemplate } from "@/content/focuses";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import type { Viewer } from "@/server/viewer";

const fields = (t: ActionTemplate) => ({
  label: t.label,
  frequency_type: t.frequency.type,
  times_per_week: t.frequency.type === "weekly" ? t.frequency.timesPerWeek : null,
  target_value: t.target?.value ?? null,
  target_unit: t.target?.unit ?? null,
});

/**
 * No decisions after she picks her Take Back Target (Suzi, Dec 20 2026): her Actions are set up for
 * her. Plus gets the lead expert's 2 Actions for this target. Free gets the lead expert's first
 * suggestion as her one personal Action (she can edit it any time). Runs once per target: anything
 * she later pauses or removes stays that way.
 */
export async function ensureStarterActions(v: Viewer & { cycle: NonNullable<Viewer["cycle"]> }): Promise<boolean> {
  const sb = await supabaseServer();
  const focus = FOCUSES[v.cycle.focus];
  if (hasPlusFeatures(v.tier)) {
    const { count } = await sb.from("actions").select("id", { count: "exact", head: true }).eq("user_id", v.userId).eq("kind", "expert").eq("focus_cycle_id", v.cycle.id);
    if (count) return false;
    // Skip a suggestion she already has as her personal Action (Free starts with the first one).
    const { data: mine } = await sb.from("actions").select("label").eq("user_id", v.userId).eq("kind", "personal").neq("status", "archived");
    const have = new Set((mine ?? []).map((a) => a.label));
    const rows = focus.actions.filter((t) => !have.has(t.label));
    if (!rows.length) return false;
    const { error } = await sb.from("actions").insert(
      rows.map((t) => ({ ...fields(t), user_id: v.userId, kind: "expert", template_key: t.key, focus_cycle_id: v.cycle.id })),
    );
    return !error;
  }
  const { count } = await sb.from("actions").select("id", { count: "exact", head: true }).eq("user_id", v.userId).eq("kind", "personal");
  if (count) return false;
  const { error } = await sb.from("actions").insert({ ...fields(focus.actions[0]), user_id: v.userId, kind: "personal" });
  return !error;
}
