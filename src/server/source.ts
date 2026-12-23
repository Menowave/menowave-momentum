import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SOURCE_COOKIE, isSourceKey, type SourceKey } from "@/content/sources";

export async function sourceFromCookie(): Promise<SourceKey | null> {
  const v = (await cookies()).get(SOURCE_COOKIE)?.value;
  return isSourceKey(v) ? v : null;
}

/** First link wins: saved once on her account (server-only app_metadata), never overwritten. */
export async function recordSource(userId: string) {
  const src = await sourceFromCookie();
  if (!src) return;
  const admin = supabaseAdmin();
  const { data } = await admin.auth.admin.getUserById(userId);
  const meta = data.user?.app_metadata ?? {};
  if (meta.source) return;
  const { error } = await admin.auth.admin.updateUserById(userId, { app_metadata: { ...meta, source: src, source_at: new Date().toISOString() } });
  if (error) console.error("recordSource", error.message);
}
