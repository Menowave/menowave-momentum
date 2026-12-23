import { NextResponse } from "next/server";
import { SOURCE_COOKIE, SOURCE_MAX_AGE, type SourceKey } from "@/content/sources";

/** app.menowave.org/msg etc: remember the first place she came from, then show the welcome page. */
export function sourceLink(key: SourceKey) {
  return (req: Request) => {
    const res = NextResponse.redirect(new URL("/", req.url), 307);
    const had = /(?:^|;\s*)mm_src=/.test(req.headers.get("cookie") ?? "");
    if (!had) res.cookies.set(SOURCE_COOKIE, key, { path: "/", maxAge: SOURCE_MAX_AGE, sameSite: "lax", secure: true });
    return res;
  };
}
