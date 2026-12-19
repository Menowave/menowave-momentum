"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { loadDraft, clearDraft } from "@/lib/draft";
import { saveAssessment } from "@/server/actions/onboarding";

/** After sign-in: moves the quiz answers from this device into her account, once. */
export default function SaveOnboarding() {
  const router = useRouter();
  const ran = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const d = loadDraft();
    if (!d.finished) {
      router.replace("/results");
      return;
    }
    saveAssessment({ responses: d.responses, focus: d.focus, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }).then((r) => {
      if (!r.ok) return setError(r.error);
      clearDraft();
      router.replace(d.focus ? "/onboarding/profile" : "/results");
    });
  }, [router]);

  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-16 text-center">
      {error ? (
        <>
          <p role="alert" className="text-[1.1rem]">{error}</p>
          <Link href="/results" className="mt-4 inline-block font-semibold text-berry underline">Back to my results</Link>
        </>
      ) : (
        <p role="status" className="text-[1.1rem]">Saving your results…</p>
      )}
    </main>
  );
}
