"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { requireOnboarded, requireViewer } from "@/server/viewer";
import { FOCUSES, templateByKey } from "@/content/focuses";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { localDate } from "@/lib/domain/dates";
import { canMarkDay, parseFrequency } from "@/lib/domain/cadence";
import { computeStreak } from "@/lib/domain/streak";
import { saverOffer } from "@/content/streak-saver";
import { supabaseAdmin } from "@/lib/supabase/admin";

type ActionInput = { label: string; frequency_type: "daily" | "weekly"; times_per_week: number | null; target_value: number | null; target_unit: string | null };

function readAction(formData: FormData, prefix = ""): ActionInput | null {
  const label = String(formData.get(`${prefix}label`) ?? "").replace(/\s+/g, " ").trim().slice(0, 120); // the box wraps on phones; no line breaks in a label
  const freq = parseFrequency(formData.get(`${prefix}frequency_type`), formData.get(`${prefix}times_per_week`));
  if (!label || !freq) return null;
  const tvRaw = String(formData.get(`${prefix}target_value`) ?? "").replace(/,/g, "").trim();
  const tv = tvRaw === "" ? null : Number(tvRaw);
  const unit = String(formData.get(`${prefix}target_unit`) ?? "").trim().slice(0, 30) || null;
  return {
    label,
    frequency_type: freq.type,
    times_per_week: freq.type === "weekly" ? freq.timesPerWeek : null,
    target_value: tv !== null && Number.isFinite(tv) && tv >= 0 ? tv : null,
    target_unit: tv !== null ? unit : null,
  };
}

/** Today's guided step: she writes her own Action (every day by default). Only if she has none yet. */
export async function createFirstAction(formData: FormData) {
  const v = await requireOnboarded();
  const input = readAction(formData);
  if (!input) redirect("/today");
  const sb = await supabaseServer();
  const { count } = await sb.from("actions").select("id", { count: "exact", head: true }).eq("user_id", v.userId).eq("kind", "personal").neq("status", "archived");
  if (!count) {
    const { error } = await sb.from("actions").insert({ ...input, user_id: v.userId, kind: "personal" });
    if (error) console.error("createFirstAction", error.message);
  }
  const back = formData.get("back") === "/momentum" ? "/momentum" : "/today";
  revalidatePath(back);
  redirect(back);
}

/** Saves the setup screen: her one personal Action, plus (Plus only) the two expert Actions. */
export async function saveMomentumSetup(formData: FormData) {
  const v = await requireOnboarded();
  const sb = await supabaseServer();

  const personal = readAction(formData, "personal_");
  if (personal) {
    const { data: existing } = await sb.from("actions").select("id").eq("user_id", v.userId).eq("kind", "personal").neq("status", "archived").maybeSingle();
    if (existing) await sb.from("actions").update({ ...personal, status: "active" }).eq("id", existing.id);
    else await sb.from("actions").insert({ ...personal, user_id: v.userId, kind: "personal" });
  }

  if (hasPlusFeatures(v.tier)) {
    const focus = FOCUSES[v.cycle.focus];
    const { data: current } = await sb.from("actions").select("id, template_key").eq("user_id", v.userId).eq("kind", "expert").neq("status", "archived");
    for (const [i, t] of focus.actions.entries()) {
      const include = formData.get(`expert_${i}_include`) === "on";
      const input = readAction(formData, `expert_${i}_`);
      const row = current?.find((c) => c.template_key === t.key);
      if (include && input) {
        if (row) await sb.from("actions").update({ ...input, status: "active" }).eq("id", row.id);
        else await sb.from("actions").insert({ ...input, user_id: v.userId, kind: "expert", template_key: t.key, focus_cycle_id: v.cycle.id });
      } else if (row) {
        await sb.from("actions").update({ status: "archived", archived_at: new Date().toISOString() }).eq("id", row.id);
      }
    }
  }
  revalidatePath("/today");
  redirect("/today?setup=1");
}

export async function updateAction(formData: FormData) {
  const v = await requireViewer();
  const sb = await supabaseServer();
  const id = String(formData.get("id") ?? "");
  const intent = String(formData.get("intent") ?? "save");
  const { data: action } = await sb.from("actions").select("id, kind, template_key").eq("id", id).eq("user_id", v.userId).maybeSingle();
  if (!action) redirect("/today");
  if (action.kind === "expert" && !hasPlusFeatures(v.tier)) redirect("/upgrade");

  if (intent === "pause") await sb.from("actions").update({ status: "paused" }).eq("id", id);
  else if (intent === "resume") await sb.from("actions").update({ status: "active" }).eq("id", id);
  else if (intent === "remove") await sb.from("actions").update({ status: "archived", archived_at: new Date().toISOString() }).eq("id", id);
  else if (intent === "reset" && action.template_key) {
    const t = templateByKey(action.template_key);
    if (t)
      await sb
        .from("actions")
        .update({
          label: t.label,
          frequency_type: t.frequency.type,
          times_per_week: t.frequency.type === "weekly" ? t.frequency.timesPerWeek : null,
          target_value: t.target?.value ?? null,
          target_unit: t.target?.unit ?? null,
        })
        .eq("id", id);
  } else {
    const input = readAction(formData);
    if (!input) redirect(`/actions/${id}?error=1`);
    await sb.from("actions").update(input).eq("id", id);
  }
  revalidatePath("/today");
  redirect("/today");
}

export type CheckinResult = { ok: boolean; done: boolean; milestone: number | null; streak: number; error?: string };

/** Tap the circle on Today. Idempotent per action per local day; also records the day's check-in. */
export async function toggleActionDone(actionId: string): Promise<CheckinResult> {
  const v = await requireViewer();
  const today = localDate(new Date(), v.timezone);
  const sb = await supabaseServer();
  const { data: log } = await sb.from("action_logs").select("action_id").eq("action_id", actionId).eq("local_date", today).maybeSingle();
  return setActionDay(actionId, today, !log);
}

/**
 * Mark one Action done (or not) on one day: today, or an earlier day this week (canMarkDay). Keeps the day's check-in in step: added with the first Action that day, removed
 * when the last one is undone (a rest-day check-in is never touched). Streaks are recomputed from history.
 */
export async function setActionDay(actionId: string, date: string, done: boolean): Promise<CheckinResult> {
  const v = await requireViewer();
  const sb = await supabaseServer();
  const today = localDate(new Date(), v.timezone);
  const fail = (error: string): CheckinResult => ({ ok: false, done: !done, milestone: null, streak: 0, error });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("That day isn't available.");
  const { data: action } = await sb.from("actions").select("id, kind, status").eq("id", actionId).eq("user_id", v.userId).maybeSingle();
  if (!action || action.status !== "active") return fail("That Action isn't active.");
  if (action.kind === "expert" && !hasPlusFeatures(v.tier)) return fail("This Action is part of Plus.");
  if (!canMarkDay(date, today)) return fail("You can fill in days from this week only.");

  if (done) {
    await sb.from("action_logs").upsert({ action_id: actionId, user_id: v.userId, local_date: date }, { onConflict: "action_id,local_date", ignoreDuplicates: true });
    await sb.from("checkins").upsert({ user_id: v.userId, local_date: date, kind: "action" }, { onConflict: "user_id,local_date", ignoreDuplicates: true });
  } else {
    await sb.from("action_logs").delete().eq("action_id", actionId).eq("local_date", date);
    const { count } = await sb.from("action_logs").select("action_id", { count: "exact", head: true }).eq("user_id", v.userId).eq("local_date", date);
    if (!count) await sb.from("checkins").delete().eq("user_id", v.userId).eq("local_date", date).eq("kind", "action");
  }
  const streak = await streakFor(v.userId, today, hasPlusFeatures(v.tier), v.streakSaves);
  revalidatePath("/today");
  revalidatePath("/momentum");
  return { ok: true, done, milestone: done && date === today ? streak.milestoneReached : null, streak: streak.current };
}

/** "I showed up today" on a rest or unscheduled day. Counts toward the streak. */
export async function restDayCheckin(): Promise<CheckinResult> {
  const v = await requireViewer();
  const sb = await supabaseServer();
  const today = localDate(new Date(), v.timezone);
  await sb.from("checkins").upsert({ user_id: v.userId, local_date: today, kind: "rest" }, { onConflict: "user_id,local_date", ignoreDuplicates: true });
  const streak = await streakFor(v.userId, today, hasPlusFeatures(v.tier), v.streakSaves);
  revalidatePath("/today");
  return { ok: true, done: true, milestone: streak.milestoneReached, streak: streak.current };
}

async function streakFor(userId: string, today: string, freezes: boolean, saved: string[] = []) {
  const sb = await supabaseServer();
  const { data } = await sb.from("checkins").select("local_date").eq("user_id", userId).order("local_date", { ascending: false }).limit(400);
  return computeStreak((data ?? []).map((r) => r.local_date), today, { freezes, saved });
}

/**
 * Streak saver: she did one tiny thing, so the missed days (1-3, once a week) stop breaking her streak.
 * Re-checks the offer on the server; stores only dates in her auth app_metadata.
 */
export async function saveMyStreak() {
  const v = await requireOnboarded();
  const sb = await supabaseServer();
  const today = localDate(new Date(), v.timezone);
  const { data } = await sb.from("checkins").select("local_date").eq("user_id", v.userId).order("local_date", { ascending: false }).limit(400);
  const dates = (data ?? []).map((r) => r.local_date);
  const last = dates.find((d) => d < today) ?? null;
  const covered = computeStreak(dates, today, { freezes: hasPlusFeatures(v.tier), saved: v.streakSaves }).frozenDays;
  const missed = saverOffer({ lastCheckin: last, today, covered, saves: v.streakSaves });
  if (missed) {
    const admin = supabaseAdmin();
    const { data: got } = await admin.auth.admin.getUserById(v.userId);
    const meta = got.user?.app_metadata ?? {};
    const saves = [...new Set([...v.streakSaves, ...missed])].sort().slice(-30);
    const { error } = await admin.auth.admin.updateUserById(v.userId, { app_metadata: { ...meta, streak_saves: saves } });
    if (error) console.error("saveMyStreak", error.message);
  }
  revalidatePath("/today");
  revalidatePath("/momentum");
  redirect("/today?saved=1");
}
