import "server-only";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import type { Viewer } from "@/server/viewer";

/**
 * Private beta for ~10 MSG members (Suzi, Dec 20 2026): Plus free for 2 weeks from a private link.
 * The code only lives in the link we hand out. Capped so a forwarded link can't run away.
 */
export const BETA = {
  code: "msg-4990d583",
  days: 14,
  cap: 15,
  note: "beta-invite",
  cookie: "mm_beta",
} as const;

export const isBetaCode = (c: string | undefined) => !!c && c === BETA.code;

/** Called on Today: if she arrived through the invite link, give her 2 weeks of Plus once. */
export async function claimBetaInvite(v: Viewer): Promise<boolean> {
  const jar = await cookies();
  if (!isBetaCode(jar.get(BETA.cookie)?.value) || v.tier !== "free") return false;
  const admin = supabaseAdmin();
  const { count: mine } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("user_id", v.userId).eq("note", BETA.note);
  if (mine) return false; // one beta per person, never renewed by reusing the link
  const { count: all } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("note", BETA.note);
  if ((all ?? 0) >= BETA.cap) return false;
  const expires = new Date(Date.now() + BETA.days * 86_400_000).toISOString();
  const { error } = await admin.from("memberships").insert({ user_id: v.userId, tier: "plus", source: "comp", status: "active", expires_at: expires, note: BETA.note });
  if (error) console.error("claimBetaInvite", error.message);
  return !error;
}

export type Survey = "day3" | "day14";

/** Which feedback check-in (if any) is due for a beta tester today. Never breaks Today if the table is missing. */
export async function surveyDue(v: Viewer): Promise<Survey | null> {
  const sb = await supabaseServer();
  const { data: m } = await sb.from("memberships").select("created_at").eq("user_id", v.userId).eq("note", BETA.note).maybeSingle();
  if (!m) return null;
  const days = Math.floor((Date.now() - new Date(m.created_at).getTime()) / 86_400_000);
  const { data: done, error } = await sb.from("beta_feedback").select("survey").eq("user_id", v.userId);
  if (error) return null;
  const has = new Set((done ?? []).map((d) => d.survey));
  if (days >= 13 && !has.has("day14")) return "day14";
  if (days >= 3 && !has.has("day3")) return "day3";
  return null;
}
