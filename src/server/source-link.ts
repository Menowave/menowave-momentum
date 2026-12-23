import { NextResponse } from "next/server";
import { SOURCE_COOKIE, SOURCE_MAX_AGE, type SourceKey } from "@/content/sources";
import { INTENT_COOKIE } from "@/content/intent";
import { getViewer } from "@/server/viewer";

/** app.menowave.org/msg etc: remember the first place she came from, then show the welcome page. */
export function sourceLink(key: SourceKey) {
  return (req: Request) => {
    const res = NextResponse.redirect(new URL("/", req.url), 307);
    remember(req, res, key);
    return res;
  };
}

/**
 * app.menowave.org/email/plus etc (Dec 23 2026): same source label, then straight to Plus.
 * Signed in: the Plus page now. New: welcome, quiz and sign-up first, then Plus (Today sends her on).
 */
export function sourcePlusLink(key: SourceKey) {
  return async (req: Request) => {
    const viewer = await getViewer().catch(() => null);
    const res = NextResponse.redirect(new URL(viewer?.cycle ? "/upgrade?from=link" : "/", req.url), 307);
    remember(req, res, key);
    if (!viewer?.cycle) res.cookies.set(INTENT_COOKIE, "plus", { path: "/", maxAge: 86400, sameSite: "lax", secure: true });
    return res;
  };
}

function remember(req: Request, res: NextResponse, key: SourceKey) {
  const had = /(?:^|;\s*)mm_src=/.test(req.headers.get("cookie") ?? "");
  if (!had) res.cookies.set(SOURCE_COOKIE, key, { path: "/", maxAge: SOURCE_MAX_AGE, sameSite: "lax", secure: true });
}
