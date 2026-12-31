"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireViewer } from "@/server/viewer";
import { CURRENT_QUIZ, REFERRAL_SOURCES } from "@/content/quiz";
import { isFocusKey } from "@/content/focuses";
import { isStageKey } from "@/content/stage";
import { rankResponses, sanitizeResponses } from "@/lib/domain/scoring";
import { isValidTimeZone, localDate } from "@/lib/domain/dates";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { env, siteForHost } from "@/lib/env";
import { headers } from "next/headers";
import { HEALTH_CONSENT_VERSION } from "@/content/links";
import { recordSource } from "@/server/source";
import { after } from "next/server";
import { sendResultsEmail } from "@/server/results-email";

type Consent = { at: string; version: string };
const validConsent = (c: unknown): c is Consent =>
  !!c && typeof c === "object" && (c as Consent).version === HEALTH_CONSENT_VERSION && !Number.isNaN(Date.parse((c as Consent).at));
const CONSENT_ERROR = "Please agree to the Health Data Notice at the start of the quiz first.";

/** Records which Health Data Notice she agreed to, and when (server-only app_metadata; she can't edit it). */
async function recordConsent(userId: string, c: Consent) {
  const admin = supabaseAdmin();
  const { data } = await admin.auth.admin.getUserById(userId);
  const meta = data.user?.app_metadata ?? {};
  const prev = meta.health_consent as Consent | undefined;
  if (prev?.version === c.version) return;
  const { error } = await admin.auth.admin.updateUserById(userId, { app_metadata: { ...meta, health_consent: { at: c.at, version: c.version, recorded_at: new Date().toISOString() } } });
  if (error) console.error("recordConsent", error.message);
}

export type SaveResult = { ok: true } | { ok: false; error: string };

/**
 * Saves a finished quiz and (optionally) her chosen focus. Ranking is recomputed here from the
 * sanitized answers; the browser's ranking is never trusted.
 */
export async function saveAssessment(input: { responses: unknown; focus: string | null; timezone: string; firstName?: string | null; stage?: unknown; consent?: unknown }): Promise<SaveResult> {
  const viewer = await requireViewer();
  const sb = await supabaseServer();
  const responses = sanitizeResponses(CURRENT_QUIZ, input.responses);
  const ranked = rankResponses(CURRENT_QUIZ, responses);

  if (isValidTimeZone(input.timezone)) {
    await sb.from("profiles").update({ timezone: input.timezone }).eq("id", viewer.userId);
  }
  const firstName = typeof input.firstName === "string" ? input.firstName.trim().slice(0, 40) : "";
  if (firstName && !viewer.firstName) {
    await sb.from("profiles").update({ first_name: firstName }).eq("id", viewer.userId);
  }

  // No new answers (she's choosing from results already saved): don't overwrite them with an empty quiz.
  if (Object.keys(responses).length === 0 && input.focus) {
    const allowed = isFocusKey(input.focus) && (viewer.rankedFocuses.length === 0 || viewer.rankedFocuses.includes(input.focus));
    if (!allowed) return { ok: false, error: "Please choose one of your results." };
    const r = await startFocus(input.focus, null);
    if (r.ok) revalidatePath("/", "layout");
    return r;
  }

  // Health answers are only stored with her recorded consent.
  if (!validConsent(input.consent)) return { ok: false, error: CONSENT_ERROR };
  await recordConsent(viewer.userId, input.consent);
  await recordSource(viewer.userId);

  const row = {
    user_id: viewer.userId,
    quiz_version: CURRENT_QUIZ.version,
    responses,
    ranked: ranked.map(({ focus, score }) => ({ focus, score })),
    is_synthetic: env.syntheticOnly,
  };
  const insert = (r: typeof row & { stage?: string }) => sb.from("assessments").insert(r).select("id").single();
  let { data: assessment, error } = await insert(isStageKey(input.stage) ? { ...row, stage: input.stage } : row);
  // If this database doesn't have the stage column yet, save without it rather than lose her results.
  if (error && isStageKey(input.stage) && /stage/i.test(error.message)) {
    console.error("saveAssessment: stage column missing, saving without it");
    ({ data: assessment, error } = await insert(row));
  }
  if (error || !assessment) {
    console.error("saveAssessment insert failed", error?.code, error?.message);
    return { ok: false, error: "We couldn't save your results. Please try again." };
  }

  // First quiz only: one "Your next step is ready" email with a link back in (never her answers).
  const { count } = await sb.from("assessments").select("id", { count: "exact", head: true }).eq("user_id", viewer.userId);
  if (count === 1) {
    const to = viewer.email, userId = viewer.userId, name = viewer.firstName || firstName || null;
    const siteUrl = siteForHost((await headers()).get("host"));
    after(() => sendResultsEmail({ to, userId, firstName: name, siteUrl }));
  }

  if (input.focus) {
    const focusOk = isFocusKey(input.focus) && (ranked.length === 0 || ranked.some((r) => r.focus === input.focus));
    if (!focusOk) return { ok: false, error: "Please choose one of your results." };
    const r = await startFocus(input.focus, assessment.id);
    if (!r.ok) return r;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Ends the current focus (keeping its history) and starts a new one. */
async function startFocus(focus: string, assessmentId: string | null): Promise<SaveResult> {
  const viewer = await requireViewer();
  const sb = await supabaseServer();
  if (!isFocusKey(focus)) return { ok: false, error: "Unknown focus." };
  if (viewer.cycle?.focus === focus) return { ok: true };

  // Free: can change her first choice until she has opened her free Fix. Plus: any time.
  if (viewer.cycle && !hasPlusFeatures(viewer.tier) && viewer.unlockedFixes.length > 0) {
    return { ok: false, error: "Changing your Take Back Target is part of Plus." };
  }
  if (viewer.cycle) {
    await sb.from("focus_cycles").update({ ended_at: new Date().toISOString() }).eq("id", viewer.cycle.id);
    // Archive (never delete) the previous expert recommendations. Her personal Action stays.
    await sb
      .from("actions")
      .update({ status: "archived", archived_at: new Date().toISOString() })
      .eq("user_id", viewer.userId)
      .eq("kind", "expert")
      .neq("status", "archived");
  }
  const { error } = await sb.from("focus_cycles").insert({
    user_id: viewer.userId,
    focus_key: focus,
    assessment_id: assessmentId,
    started_on: localDate(new Date(), viewer.timezone),
  });
  if (error) return { ok: false, error: "We couldn't save your Take Back Target. Please try again." };
  return { ok: true };
}

export async function chooseFocus(formData: FormData) {
  const focus = String(formData.get("focus") ?? "");
  const viewer = await requireViewer();
  if (!isFocusKey(focus)) redirect("/focus/change");
  // Plus can pick any focus. Free picks from her results (or anything if she had no results).
  const allowed = hasPlusFeatures(viewer.tier) || viewer.rankedFocuses.length === 0 || viewer.rankedFocuses.includes(focus);
  if (!allowed) redirect(`/focus/change?error=${encodeURIComponent("Please choose one of your results.")}`);
  const r = await startFocus(focus, null);
  if (!r.ok) redirect(`/focus/change?error=${encodeURIComponent(r.error)}`);
  revalidatePath("/", "layout");
  redirect("/today");
}

export async function saveProfileBasics(formData: FormData) {
  const viewer = await requireViewer();
  const sb = await supabaseServer();
  const firstName = String(formData.get("first_name") ?? "").trim().slice(0, 60) || null;
  const consent = formData.get("marketing_consent") === "on";
  const source = String(formData.get("referral_source") ?? "");
  await sb
    .from("profiles")
    .update({
      first_name: firstName,
      marketing_consent: consent,
      marketing_consent_at: consent ? new Date().toISOString() : null,
      referral_source: (REFERRAL_SOURCES as readonly string[]).includes(source) ? source : null,
    })
    .eq("id", viewer.userId);
  revalidatePath("/", "layout");
  redirect(viewer.cycle ? "/today" : "/results");
}

const HANDOFF_TTL_MS = 2 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Signed-out step, right before the sign-in email is sent: parks the finished quiz on the server
 * under an unguessable id that travels in the sign-in link. This lets her finish signing in from a
 * different browser (phones often open email links in Gmail's or Outlook's in-app browser).
 */
export async function parkQuiz(input: { responses: unknown; focus: string | null; stage?: unknown; consent?: unknown }): Promise<string | null> {
  const responses = sanitizeResponses(CURRENT_QUIZ, input.responses);
  if (Object.keys(responses).length === 0 || !validConsent(input.consent)) return null;
  const focus = input.focus && isFocusKey(input.focus) ? input.focus : null;
  const admin = supabaseAdmin();
  await admin.from("quiz_handoffs").delete().lt("created_at", new Date(Date.now() - HANDOFF_TTL_MS).toISOString());
  const { data, error } = await admin
    .from("quiz_handoffs")
    // Stage rides along inside the parked JSON (no extra column needed); it's stripped again on claim.
    .insert({ quiz_version: CURRENT_QUIZ.version, responses: { ...responses, ...(isStageKey(input.stage) ? { __stage: input.stage } : {}), __consent: input.consent }, focus })
    .select("id")
    .single();
  return error || !data ? null : data.id;
}

/** Signed-in step: claims a parked quiz once (it is deleted as it's read) and saves it to her account. */
export async function claimQuiz(id: string, timezone: string): Promise<SaveResult & { focus?: string | null }> {
  await requireViewer();
  if (!UUID.test(id)) return { ok: false, error: "We couldn't find your quiz answers. Please take the quiz again." };
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("quiz_handoffs")
    .delete()
    .eq("id", id)
    .gt("created_at", new Date(Date.now() - HANDOFF_TTL_MS).toISOString())
    .select("quiz_version, responses, focus")
    .maybeSingle();
  if (!data || data.quiz_version !== CURRENT_QUIZ.version) {
    return { ok: false, error: "We couldn't find your quiz answers. Please take the quiz again." };
  }
  const parked = (data.responses as Record<string, unknown> | null) ?? {};
  const r = await saveAssessment({ responses: data.responses, focus: data.focus, timezone, stage: parked.__stage, consent: parked.__consent });
  return r.ok ? { ok: true, focus: data.focus } : r;
}

/** Drops a parked quiz that's no longer needed (the answers were saved from this device instead). */
export async function discardParkedQuiz(id: string): Promise<void> {
  await requireViewer();
  if (UUID.test(id)) await supabaseAdmin().from("quiz_handoffs").delete().eq("id", id);
}
