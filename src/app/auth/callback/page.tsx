"use client";
import { useEffect, useRef, useState } from "react";
import { SOURCE_COOKIE, SOURCE_MAX_AGE, isSourceKey } from "@/content/sources";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/browser";

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/today");

/**
 * Where the sign-in email link lands. The session arrives in the URL fragment (never sent to our
 * server or logged), so this works in whichever browser opens the email.
 */
export default function AuthCallback() {
  const router = useRouter();
  const ran = useRef(false);
  const [failed, setFailed] = useState(false);

  const [retry, setRetry] = useState("/signin");

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const url = new URL(window.location.href);
    const next = safeNext(url.searchParams.get("next"));
    // Her beta invite rides in the link, so it counts even when the email opens in a different browser.
    const beta = url.searchParams.get("b");
    if (beta && /^[a-z0-9-]{4,40}$/i.test(beta)) {
      document.cookie = `mm_beta=${encodeURIComponent(beta)}; path=/; max-age=${30 * 86400}; samesite=lax; secure`;
    }
    // So does where she first found us (first link wins).
    const src = url.searchParams.get("s");
    if (src && isSourceKey(src) && !/(?:^|; )mm_src=/.test(document.cookie)) {
      document.cookie = `${SOURCE_COOKIE}=${src}; path=/; max-age=${SOURCE_MAX_AGE}; samesite=lax; secure`;
    }
    if (url.searchParams.get("i") === "plus") document.cookie = `mm_intent=plus; path=/; max-age=86400; samesite=lax; secure`;
    setRetry(`/signin?next=${encodeURIComponent(next)}`);
    const hash = new URLSearchParams(url.hash.slice(1));
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    // Older links (PKCE ?code=) still go through the server route.
    if (url.searchParams.get("code") || url.searchParams.get("token_hash")) {
      window.location.replace(`/auth/confirm${url.search}`);
      return;
    }
    const sb = supabaseBrowser();
    const go = () => {
      router.replace(next);
      router.refresh();
    };
    if (!access_token || !refresh_token) {
      // The link and the sign-in code are one pass: once she typed the code, the link is used up.
      // If she's already signed in on this browser, just carry on.
      sb.auth.getSession().then(({ data }) => (data.session ? go() : setFailed(true)));
      return;
    }
    history.replaceState(null, "", url.pathname + url.search); // drop tokens from the address bar
    sb.auth.setSession({ access_token, refresh_token }).then(({ error }) => (error ? setFailed(true) : go()));
  }, [router]);

  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-16 text-center">
      {failed ? (
        <>
          <h1 role="alert" className="text-[1.9rem] leading-tight">This link has already been used.</h1>
          <p className="mt-3 text-[1.05rem] text-muted">
            The link and the sign-in code in that email work only once, together. Enter your email, type in the new code we send you, and you&apos;ll pick up where you left off.
          </p>
          <Link href={retry} className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-berry px-6 font-semibold text-white">Send me a new code</Link>
        </>
      ) : (
        <p role="status" className="text-[1.1rem]">Signing you in…</p>
      )}
    </main>
  );
}
