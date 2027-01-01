import { addDays, localDate, type LocalDate } from "@/lib/domain/dates";
import { SOURCES, isSourceKey } from "@/content/sources";

/**
 * Daily numbers for the founders (Suzi, Dec 23 2026): totals per source link, nothing else.
 * No names, emails or answers. Beta testers, plus-addressed test emails and @menowave.org are left out.
 */
export type NUser = { id: string; email?: string | null; created_at: string; app_metadata?: Record<string, unknown> };
export type NLead = { email: string; source?: string | null; created_at: string };
export type NMembership = { user_id: string; source: string; status: string; created_at: string; updated_at: string; cancel_at_period_end: boolean };
export type Row = { label: string; quiz: [number, number]; signups: [number, number]; paid: [number, number]; cancels: [number, number] };

export const TZ = "America/Boise";
const isTest = (email?: string | null) => !email || email.includes("+") || email.toLowerCase().endsWith("@menowave.org");
const labelOf = (s: unknown) => (isSourceKey(s) ? SOURCES[s] : "No link");
const PAID = new Set(["active", "trialing", "past_due"]);

export function dailyNumbers(now: Date, users: NUser[], leads: NLead[], memberships: NMembership[]): { day: LocalDate; rows: Row[]; total: Row } {
  const day = addDays(localDate(now, TZ), -1);
  const on = (iso: string) => localDate(new Date(iso), TZ) === day;
  const testers = new Set(users.filter((u) => u.app_metadata?.beta_invite).map((u) => (u.email ?? "").toLowerCase()));
  const real = users.filter((u) => !u.app_metadata?.beta_invite && !isTest(u.email));
  const srcByUser = new Map(real.map((u) => [u.id, labelOf(u.app_metadata?.source)]));
  const rows = new Map<string, Row>();
  const row = (label: string) => {
    if (!rows.has(label)) rows.set(label, { label, quiz: [0, 0], signups: [0, 0], paid: [0, 0], cancels: [0, 0] });
    return rows.get(label)!;
  };
  const bump = (pair: [number, number], yesterday: boolean) => { pair[1]++; if (yesterday) pair[0]++; };

  for (const l of leads) if (!isTest(l.email) && !testers.has(l.email.toLowerCase())) bump(row(labelOf(l.source)).quiz, on(l.created_at));
  for (const u of real) bump(row(srcByUser.get(u.id)!).signups, on(u.created_at));
  for (const m of memberships) {
    if (m.source !== "stripe" || !srcByUser.has(m.user_id)) continue;
    const r = row(srcByUser.get(m.user_id)!);
    if (PAID.has(m.status) && !m.cancel_at_period_end) bump(r.paid, on(m.created_at));
    if (m.status === "canceled" || m.cancel_at_period_end) bump(r.cancels, on(m.updated_at));
  }
  const order = [...Object.values(SOURCES), "No link"];
  const list = [...rows.values()].sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  const sum = (k: "quiz" | "signups" | "paid" | "cancels"): [number, number] => [list.reduce((n, r) => n + r[k][0], 0), list.reduce((n, r) => n + r[k][1], 0)];
  return { day, rows: list, total: { label: "All links", quiz: sum("quiz"), signups: sum("signups"), paid: sum("paid"), cancels: sum("cancels") } };
}

export function dailyNumbersText(r: ReturnType<typeof dailyNumbers>, sample = false, starts?: [number, number]): { subject: string; text: string } {
  const d = new Date(`${r.day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  const cell = ([y, t]: [number, number]) => `${y} (total ${t})`;
  const block = (x: Row) => `${x.label}\n  Finished the quiz: ${cell(x.quiz)}\n  Signed up free: ${cell(x.signups)}\n  New paid Plus: ${cell(x.paid)}\n  Cancelled: ${cell(x.cancels)}`;
  const t = r.total;
  const text = [
    sample ? "SAMPLE: this is a test of the daily numbers email.\n" : "",
    `Yesterday (${d}), with totals so far:`,
    "",
    ...(starts ? [`Started the quiz: ${cell(starts)}`] : []),
    block(t),
    "",
    "By link:",
    "",
    ...(r.rows.length ? r.rows.map(block) : ["No activity yet."]),
    "",
    "Testers and test accounts are left out. No names, emails or quiz answers are included.",
    "Menopause Momentum by Menowave",
  ].join("\n");
  return { subject: `${sample ? "[Sample] " : ""}Momentum yesterday: ${t.signups[0]} sign-ups, ${t.paid[0]} paid`, text };
}
