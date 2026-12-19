import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { supabaseServer } from "@/lib/supabase/server";

/** Downloads everything stored about the signed-in user as JSON. RLS limits every query to her rows. */
export async function GET() {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const sb = await supabaseServer();
  const tables = ["profiles", "assessments", "focus_cycles", "fix_unlocks", "actions", "action_logs", "checkins", "journal_entries", "memberships", "access_requests"] as const;
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), email: v.email };
  for (const t of tables) {
    const { data } = await sb.from(t).select("*");
    out[t] = data ?? [];
  }
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="menopause-momentum-export.json"`,
      "Cache-Control": "no-store",
    },
  });
}
