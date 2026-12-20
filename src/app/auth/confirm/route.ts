import { type NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

/** Fallback for the link in the sign-in email (the code is the primary path). */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const nextRaw = url.searchParams.get("next") ?? "/today";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/today";
  const code = url.searchParams.get("code");
  const sb = await supabaseServer();
  if (token_hash && type) {
    const { error } = await sb.auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  } else if (code) {
    // Default Supabase email link (PKCE). Works when opened in the same browser that asked for it.
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/signin?error=link", url.origin));
}
