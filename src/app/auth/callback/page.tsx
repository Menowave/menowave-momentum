"use client";
import { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const url = new URL(window.location.href);
    const next = safeNext(url.searchParams.get("next"));
    const hash = new URLSearchParams(url.hash.slice(1));
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    // Older links (PKCE ?code=) still go through the server route.
    if (url.searchParams.get("code") || url.searchParams.get("token_hash")) {
      window.location.replace(`/auth/confirm${url.search}`);
      return;
    }
    if (!access_token || !refresh_token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    history.replaceState(null, "", url.pathname + url.search); // drop tokens from the address bar
    supabaseBrowser()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        if (error) return setFailed(true);
        router.replace(next);
        router.refresh();
      });
  }, [router]);

  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-16 text-center">
      {failed ? (
        <>
          <p role="alert" className="text-[1.1rem]">That sign-in link expired or was already used.</p>
          <Link href="/signin" className="mt-4 inline-flex min-h-12 items-center font-semibold text-berry underline">Get a new one</Link>
        </>
      ) : (
        <p role="status" className="text-[1.1rem]">Signing you in…</p>
      )}
    </main>
  );
}
