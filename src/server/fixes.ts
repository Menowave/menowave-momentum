import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fixAccess } from "@/lib/domain/entitlements";
import type { FocusKey } from "@/content/focuses";
import type { Viewer } from "@/server/viewer";

/**
 * Decides access to a Fix on the server. When a Free member opens her available Fix for the first
 * time, it becomes her one free Fix (recorded with the service role, since users can't write unlocks).
 */
export async function openFix(viewer: Viewer, focus: FocusKey) {
  const access = fixAccess({
    tier: viewer.tier,
    focus,
    currentFocus: viewer.cycle?.focus ?? null,
    rankedFocuses: viewer.rankedFocuses,
    unlockedFocuses: viewer.unlockedFixes,
  });
  if (access.allowed && access.reason === "free-available") {
    await supabaseAdmin().from("fix_unlocks").upsert({ user_id: viewer.userId, focus_key: focus }, { onConflict: "user_id,focus_key", ignoreDuplicates: true });
  }
  return access;
}
