"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { loadDraft, clearDraft } from "@/lib/draft";
import { claimQuiz, discardParkedQuiz, saveAssessment } from "@/server/actions/onboarding";

/**
 * After sign-in: moves the quiz answers into her account, once. Uses this browser's copy when it has
 * one; otherwise claims the copy parked on the server (she signed in from a different browser).
 */
export default function SaveOnboarding() {
  const router = useRouter();
  const ran = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const handoff = new URLSearchParams(window.location.search).get("h");
    const d = loadDraft();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    (async () => {
      if (d.finished) {
        const r = await saveAssessment({ responses: d.responses, focus: d.focus, timezone: tz, firstName: d.name ?? null, stage: d.stage, consent: d.consent });
        if (!r.ok) return setError(r.error);
        clearDraft();
        if (handoff) discardParkedQuiz(handoff).catch(() => {});
        return router.replace(d.focus ? "/today" : "/results");
      }
      if (handoff) {
        const r = await claimQuiz(handoff, tz);
        // Already claimed (e.g. she reopened the email link after typing the code): just take her home.
        // Today sends her to her results if she has none yet.
        if (!r.ok) return router.replace("/today");
        return router.replace(r.focus ? "/today" : "/results");
      }
      router.replace("/results");
    })();
  }, [router]);

  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-16 text-center">
      {error ? (
        <>
          <p role="alert" className="text-[1.1rem]">{error}</p>
          <Link href="/quiz" className="mt-4 inline-block min-h-12 font-semibold text-berry underline">Take the quiz again</Link>
        </>
      ) : (
        <p role="status" className="text-[1.1rem]">Saving your results…</p>
      )}
    </main>
  );
}
