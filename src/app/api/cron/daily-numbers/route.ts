import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SUPPORT_EMAIL } from "@/content/links";
import { dailyNumbers, dailyNumbersText, type NLead, type NMembership, type NUser } from "@/lib/domain/daily-numbers";

// Runs every morning (vercel.json). Daily emails start Mon Jan 4 2027 (launch week, Suzi Dec 27); ?sample=1 sends one marked sample.
// Resend's idempotency key means at most one email per day (and one sample per day), however often it's called.
const START = "2027-01-04";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const sample = new URL(req.url).searchParams.get("sample") === "1";
  if (secret && !sample && req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Unauthorized", { status: 401 });
  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ sent: false, reason: "no email key" });

  const admin = supabaseAdmin();
  const users: NUser[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...(data.users as NUser[]));
    if (data.users.length < 1000) break;
  }
  const leads = await admin.from("leads").select("email, source, created_at").limit(100000);
  const mem = await admin.from("memberships").select("user_id, source, status, created_at, updated_at, cancel_at_period_end").eq("source", "stripe").limit(100000);

  const result = dailyNumbers(new Date(), users, (leads.data ?? []) as NLead[], (mem.data ?? []) as NMembership[]);
  if (!sample && result.day < addOneDayBefore(START)) return NextResponse.json({ sent: false, reason: "starts Jan 4" });
  // Anonymous quiz-start counts (table added Jan 1 2027; skipped if it isn't there).
  const qs = await admin.from("quiz_starts").select("day, starts").limit(10000);
  const starts: [number, number] | undefined = qs.error ? undefined : [
    (qs.data ?? []).filter((d) => d.day === result.day).reduce((n, d) => n + d.starts, 0),
    (qs.data ?? []).reduce((n, d) => n + d.starts, 0),
  ];
  const { subject, text } = dailyNumbersText(result, sample, starts);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `daily-numbers-${sample ? "sample-" : ""}${result.day}` },
    body: JSON.stringify({ from: "Menopause Momentum <noreply@app.menowave.org>", to: (process.env.NUMBERS_TO || SUPPORT_EMAIL).split(",").map((s) => s.trim()), subject, text }),
    signal: AbortSignal.timeout(8000),
  });
  return NextResponse.json({ sent: res.ok, day: result.day });
}

// The first email (Jan 4) reports Jan 3, so the first report day is the day before START.
function addOneDayBefore(d: string) {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() - 1);
  return t.toISOString().slice(0, 10);
}
