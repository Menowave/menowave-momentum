import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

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
  // Contact and marketing-consent record (server-only table, so read it with the admin client by her email).
  const { data: leads } = await supabaseAdmin().from("leads").select("email, first_name, phone, email_opt_in, email_opt_in_at, email_opt_in_text, sms_opt_in, sms_opt_in_at, sms_opt_in_text, health_consent_version, health_consent_at, created_at").eq("email", v.email.toLowerCase());
  out.leads = leads ?? [];
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="menopause-momentum-export.json"`,
      "Cache-Control": "no-store",
    },
  });
}
