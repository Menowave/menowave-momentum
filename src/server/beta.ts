import "server-only";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import type { Viewer } from "@/server/viewer";
import { localDate } from "@/lib/domain/dates";

/**
 * Private beta for ~20 MSG members (Suzi, Dec 20 2026): Free days 1-3, then Plus free through Jan 31 2027
 * for everyone (her call), from one private link. After that: back to Free with a "Keep Plus" prompt.
 * The code only lives in the link we hand out. Capped so a forwarded link can't run away.
 */
export const BETA = {
  code: "msg-4990d583",
  days: 14,
  /** No headcount limit (Suzi, Dec 21): the link closes by date instead. This is only a safety net if the link leaks publicly. */
  cap: 300,
  /** Link stops accepting new testers at the end of Fri Jan 1 2027, US Pacific (reopened Dec 27, Suzi). Launch is the week of Jan 4. */
  joinUntil: "2027-01-02T08:00:00Z",
  /** Women who opened the link by Friday night have until the end of Sat Jan 2 Pacific to finish signing up (before the Jan 4 launch). */
  enrollUntil: "2027-01-03T08:00:00Z",
  note: "beta-invite",
  /** Testers who start from here on (Suzi, Dec 27) see both surveys at once; answering survey 1 turns on Plus right away. */
  upfrontFrom: "2026-12-27T21:00:00Z",
  cookie: "mm_beta",
  /** Tester Plus ends at the end of Jan 31 2027, US Pacific (Suzi chose "everyone free until Jan 31"). */
  plusUntil: "2027-02-01T08:00:00Z",
} as const;

type MembershipLike = { tier: string; status: string; expires_at: string | null; source: string; note?: string | null };
const granting = (m: MembershipLike, now: number) => ["active", "trialing", "past_due"].includes(m.status) && (!m.expires_at || new Date(m.expires_at).getTime() > now);

/**
 * Where she stands with tester Plus: "active" (her only Plus is the beta gift), "ended" (gift is over,
 * no paid plan), or null (not a tester, or she has her own paid/club access).
 */
export function betaPlusState(ms: MembershipLike[], now = Date.now()): { state: "active" | "ended"; until: string } | null {
  const beta = ms.find((m) => m.note === BETA.note);
  if (!beta?.expires_at) return null;
  const otherAccess = ms.some((m) => m.note !== BETA.note && granting(m, now));
  if (otherAccess) return null;
  return { state: granting(beta, now) ? "active" : "ended", until: beta.expires_at };
}

export const isBetaCode = (c: string | undefined) => !!c && c === BETA.code;
export const betaOpen = (now = Date.now()) => now < Date.parse(BETA.joinUntil);

const DAY = 86_400_000;

export const untilLabel = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Los_Angeles" });

/** Today's "Keep Plus" card: in the last 7 days of tester Plus, and after it ends. */
export function keepPlusPrompt(ms: MembershipLike[], now = Date.now()): { state: "active" | "ended"; untilLabel: string } | null {
  const b = betaPlusState(ms, now);
  if (!b) return null;
  if (b.state === "active" && new Date(b.until).getTime() - now > 7 * DAY) return null;
  return { state: b.state, untilLabel: untilLabel(b.until) };
}
/**
 * Ages are FULL days since her beta start, so age 0 = calendar day 1.
 * Shortened Dec 23 2026 (Suzi: all answers in by Mon Dec 28): day-3 check-in on calendar day 3 (age 2),
 * Plus right after it or on calendar day 4 (age 3), final check-in on calendar day 5 (age 4).
 */
export const PLUS_FROM_DAY = 3;
/** Check-ins: day 3 covers Free, day 5 covers Plus. The final one is stored as "day14" (DB key kept, no new SQL). */
export const CHECKIN_DAYS = { day3: 2, day14: 4 } as const;

/** Marks a signed-in member as a tester (once) when she opens the invite link while signed in. */
export async function enrollBeta(userId: string): Promise<void> {
  try {
    if (!betaOpen() || Date.now() >= Date.parse(BETA.enrollUntil)) return;
    const admin = supabaseAdmin();
    const { data } = await admin.auth.admin.getUserById(userId);
    const user = data.user;
    if (!user || user.app_metadata?.beta_invite) return;
    await admin.auth.admin.updateUserById(userId, { app_metadata: { ...user.app_metadata, beta_invite: new Date().toISOString() } });
  } catch (e) {
    console.error("enrollBeta", String(e));
  }
}

/** The final (Plus) check-in shows from the calendar day after Plus turned on, never the same day. */
export const finalCheckinReady = (plusDay: string, today: string) => plusDay < today;

export type Survey = "day3" | "day14";
type BetaToday = { reload: boolean; surveys: Survey[]; upfront: boolean };

/**
 * Everything the beta needs on Today, in one pass:
 * 1. Invite cookie on this device -> mark her a tester (app_metadata.beta_invite = start time). Free for now.
 * 2. From day 4, or once she's answered the day-3 check-in, give Plus through Jan 31 once.
 * 3. Day 3 and day 5 (calendar days from her beta start) -> check-in card.
 * Never breaks Today: any failure just means no beta extras.
 */
export async function betaToday(v: Viewer): Promise<BetaToday> {
  const none: BetaToday = { reload: false, surveys: [], upfront: false };
  try {
    const admin = supabaseAdmin();
    const { data: got } = await admin.auth.admin.getUserById(v.userId);
    const user = got.user;
    if (!user) return none;
    let start = user.app_metadata?.beta_invite as string | undefined;
    if (!start) {
      const jar = await cookies();
      if (!isBetaCode(jar.get(BETA.cookie)?.value) || Date.now() >= Date.parse(BETA.enrollUntil)) return none;
      start = new Date().toISOString();
      const { error } = await admin.auth.admin.updateUserById(v.userId, { app_metadata: { ...user.app_metadata, beta_invite: start } });
      if (error) return none;
    }
    const age = Math.floor((Date.now() - new Date(start).getTime()) / DAY);
    const upfront = start >= BETA.upfrontFrom;

    const sb = await supabaseServer();
    const { data: done, error } = await sb.from("beta_feedback").select("survey").eq("user_id", v.userId);
    const has = new Set((error ? [] : (done ?? [])).map((d) => d.survey));

    if (v.tier === "free" && ((upfront || age >= PLUS_FROM_DAY - 1) && has.has("day3") || age >= PLUS_FROM_DAY)) {
      const { count: mine } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("user_id", v.userId).eq("note", BETA.note);
      const { count: all } = await admin.from("memberships").select("id", { count: "exact", head: true }).eq("note", BETA.note);
      if (!mine && (all ?? 0) < BETA.cap) {
        // Everyone keeps Plus through Jan 31; anyone joining later still gets at least 2 weeks.
        const expires = new Date(Math.max(Date.parse(BETA.plusUntil), Date.now() + BETA.days * DAY)).toISOString();
        const { data: mineRow, error: e } = await admin.from("memberships").insert({ user_id: v.userId, tier: "plus", source: "comp", status: "active", expires_at: expires, note: BETA.note }).select("id").single();
        if (e) console.error("beta plus", e.message);
        else {
          // Two Today loads at the same moment can both grant (seen Dec 26): keep the first grant, drop ours if it lost.
          const { data: grants } = await admin.from("memberships").select("id").eq("user_id", v.userId).eq("note", BETA.note).order("created_at").order("id");
          if (grants && grants.length > 1 && grants[0].id !== mineRow.id) await admin.from("memberships").delete().eq("id", mineRow.id);
          return { reload: true, surveys: [], upfront };
        }
      }
    }

    if (error) return none; // feedback table missing: no check-in cards
    // New testers (from Dec 27): both surveys on Today from day 1, each open whenever she likes.
    if (upfront) return { reload: false, surveys: (["day3", "day14"] as const).filter((x) => !has.has(x)), upfront };
    // The first check-in always comes first (Dec 26 2026: a late tester saw the final one first).
    if (age >= CHECKIN_DAYS.day3 && !has.has("day3")) return { reload: false, surveys: ["day3"], upfront };
    // The final one asks about Plus, so it waits until she's had Plus since at least yesterday (her local day).
    if (age >= CHECKIN_DAYS.day14 && !has.has("day14")) {
      const { data: plusRow } = await admin.from("memberships").select("created_at").eq("user_id", v.userId).eq("tier", "plus").order("created_at").limit(1).maybeSingle();
      if (plusRow && finalCheckinReady(localDate(new Date(plusRow.created_at), v.timezone), v.today)) return { reload: false, surveys: ["day14"], upfront };
    }
    return none;
  } catch (e) {
    console.error("betaToday", String(e));
    return none;
  }
}
