import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { effectiveTier, type MembershipRow, type Tier } from "@/lib/domain/entitlements";
import { localDate } from "@/lib/domain/dates";
import { isFocusKey, type FocusKey } from "@/content/focuses";

export type Viewer = {
  userId: string;
  email: string;
  firstName: string | null;
  timezone: string;
  tier: Tier;
  memberships: (MembershipRow & { source: string; cancel_at_period_end: boolean; current_period_end: string | null; note: string | null })[];
  today: string;
  cycle: { id: string; focus: FocusKey; startedOn: string } | null;
  rankedFocuses: FocusKey[];
  latestAssessmentAt: string | null;
  unlockedFixes: FocusKey[];
  /** Missed days she covered with a streak saver (auth app_metadata.streak_saves; no schema change). */
  streakSaves: string[];
};

/** Loads the signed-in user's state once per request. Returns null when signed out. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  const [profile, memberships, cycle, assessment, unlocks] = await Promise.all([
    sb.from("profiles").select("first_name, timezone").eq("id", user.id).maybeSingle(),
    sb.from("memberships").select("tier, status, expires_at, source, cancel_at_period_end, current_period_end, note").eq("user_id", user.id),
    sb.from("focus_cycles").select("id, focus_key, started_on").eq("user_id", user.id).is("ended_at", null).maybeSingle(),
    sb.from("assessments").select("ranked, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    sb.from("fix_unlocks").select("focus_key").eq("user_id", user.id),
  ]);

  for (const [name, r] of Object.entries({ profile, memberships, cycle, assessment, unlocks })) {
    if (r.error) console.error(`getViewer: ${name} query failed`, r.error.code, r.error.message);
  }
  const tz = profile.data?.timezone ?? "America/New_York";
  const ranked = ((assessment.data?.ranked as { focus: string }[] | null) ?? []).map((r) => r.focus).filter(isFocusKey);
  const ms = (memberships.data ?? []) as Viewer["memberships"];
  return {
    userId: user.id,
    email: user.email ?? "",
    firstName: profile.data?.first_name ?? null,
    timezone: tz,
    tier: effectiveTier(ms),
    memberships: ms,
    today: localDate(new Date(), tz),
    cycle: cycle.data && isFocusKey(cycle.data.focus_key) ? { id: cycle.data.id, focus: cycle.data.focus_key, startedOn: cycle.data.started_on } : null,
    rankedFocuses: ranked,
    latestAssessmentAt: assessment.data?.created_at ?? null,
    unlockedFixes: (unlocks.data ?? []).map((u) => u.focus_key).filter(isFocusKey),
    streakSaves: Array.isArray(user.app_metadata?.streak_saves) ? (user.app_metadata.streak_saves as unknown[]).filter((d): d is string => typeof d === "string") : [],
  };
});

export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/signin");
  return v;
}

/** Signed in AND has picked a focus; otherwise send her to the right onboarding step. */
export async function requireOnboarded(): Promise<Viewer & { cycle: NonNullable<Viewer["cycle"]> }> {
  const v = await requireViewer();
  if (!v.cycle) redirect("/results");
  return v as Viewer & { cycle: NonNullable<Viewer["cycle"]> };
}
