import "server-only";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import type { Viewer } from "@/server/viewer";

/**
 * Private beta for ~10 MSG members (Suzi, Dec 20 2026): Free days 1-3, then Plus free for 2 weeks, from one private link.
 * The code only lives in the link we hand out. Capped so a forwarded link can't run away.
 */
export const BETA = {
  code: "msg-4990d583",
  days: 14,
  cap: 20,
  note: "beta-invite",
  cookie: "mm_beta",
} as const;

export const isBetaCode = (c: string | undefined) => !!c && c === BETA.code;

const DAY = 86_400_000;
/** Plus starts on day 4 (or right after the day-3 check-in), so testers see Free first (Suzi, Dec 20 2026). */
export const PLUS_FROM_DAY = 4;
/** Check-ins: day 3 covers Free, day 7 covers Plus. The final one is stored as "day14" (DB key kept, no new SQL). */
export const CHECKIN_DAYS = { day3: 3, day14: 7 } as const;

export type Survey = "day3" | "day14";
type BetaToday = { reload: boolean; survey: Survey | null };

/**
 * Everything the beta needs on Today, in one pass:
 * 1. Invite cookie on this device -> mark her a tester (app_metadata.beta_invite = start time). Free for now.
 * 2. From day 4, or once she's answered the day-3 check-in, give 14 days of Plus once (capped).
 * 3. Day 3 and day 7 (counted from her beta start) -> check-in card.
 * Never breaks Today: any failure just means no beta extras.
 */
export async function betaToday(v: Viewer): Promise<BetaToday> {
  const none = { reload: false, survey: null };
  try {
    const admin = supabaseAdmin();
    const { data: got } = await admin.auth.admin.getUserById(v.userId);
    const user = got.user;
    if (!user) return none;
    let start = user.app_metadata?.beta_invite as string | undefined;
    if (!start) {
      const jar = await cookies();
      if (!isBetaCode(jar.get(BETA.cookie)?.value)) return none;
      start = new Date().toISOString();
      const { error } = await admin.auth.admin.updateUserById(v.userId, { app_metadata: { ...user.app_metadata, beta_invite: start } });
      if (error) return none;
    }
    const age = Math.floor((Date.now() - new Date(start).getTime()) / DAY);

    const sb = await supabaseServer();
    const { data: done, error } = await sb.from("beta_feedback").select("survey").eq("user_id", v.userId);
    const has = new Set((error ? [] : (done ?? [])).map((d) => d.survey));

    if (v.tier === "free" && (age >= PLUS_FROM_DAY - 1 && has.has("day3") || age >= PLUS_FROM_DAY)) {
      const { count: mine } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("user_id", v.userId).eq("note", BETA.note);
      const { count: all } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("note", BETA.note);
      if (!mine && (all ?? 0) < BETA.cap) {
        const expires = new Date(Date.now() + BETA.days * DAY).toISOString();
        const { error: e } = await admin.from("memberships").insert({ user_id: v.userId, tier: "plus", source: "comp", status: "active", expires_at: expires, note: BETA.note });
        if (e) console.error("beta plus", e.message);
        else return { reload: true, survey: null };
      }
    }

    if (error) return none; // feedback table missing: no check-in cards
    if (age >= CHECKIN_DAYS.day14 && !has.has("day14")) return { reload: false, survey: "day14" };
    if (age >= CHECKIN_DAYS.day3 && !has.has("day3")) return { reload: false, survey: "day3" };
    return none;
  } catch (e) {
    console.error("betaToday", String(e));
    return none;
  }
}
