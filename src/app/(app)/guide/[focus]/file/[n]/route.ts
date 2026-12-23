import { NextResponse } from "next/server";
import { getViewer } from "@/server/viewer";
import { FOCUSES, isFocusKey } from "@/content/focuses";
import { fixAccess } from "@/lib/domain/entitlements";

/**
 * Serves a guide's PDF from our own address (Dec 23 2026), so in-app browsers (Facebook, Messenger)
 * don't warn that she's leaving, and only members with access to that guide can open it.
 * The original file stays where it is; we only pass it through.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ focus: string; n: string }> }) {
  const { focus, n } = await params;
  if (!isFocusKey(focus)) return new NextResponse("Not found", { status: 404 });
  const v = await getViewer();
  if (!v?.cycle) return new NextResponse("Please sign in", { status: 401 });
  const access = fixAccess({ tier: v.tier, focus, currentFocus: v.cycle.focus, rankedFocuses: v.rankedFocuses, unlockedFocuses: v.unlockedFixes });
  if (!access.allowed) return new NextResponse("Not available", { status: 403 });
  const m = FOCUSES[focus].fix.media[Number(n)];
  if (!m || m.kind !== "pdf") return new NextResponse("Not found", { status: 404 });
  const origin = process.env.GUIDE_MEDIA_ORIGIN; // tests only: serve the same paths from a local server
  const url = origin ? m.url.replace(/^https:\/\/[^/]+/, origin) : m.url;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok || !res.body) return new NextResponse("Couldn't load the guide", { status: 502 });
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${m.label.replace(/[^A-Za-z0-9 -]/g, "")}.pdf"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
