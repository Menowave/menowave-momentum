import Link from "next/link";

/** DRAFT safety copy. Needs clinical/expert review. Always free, never behind a paywall. */
export function HelpNow({ compact = false }: { compact?: boolean }) {
  return (
    <aside aria-label="Help is available" className="rounded-3xl border-2 border-teal bg-sea p-5">
      {/* Jen-approved (licensed therapist), Dec 20 2026. Points only to 988/911, never to Menowave. */}
      <p className={compact ? "text-[1.05rem] font-medium" : "text-[1.15rem] font-medium"}>
        If you&apos;re feeling hopeless or thinking about hurting yourself, call or text <strong>988</strong> (Suicide &amp; Crisis Lifeline) any time, day or night. If you&apos;re in danger right now, call <strong>911</strong>. Menowave can&apos;t respond to emergencies, so please reach out to them first.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <a href="tel:988" className="inline-flex min-h-12 items-center rounded-full bg-plum px-5 font-semibold text-white">Call 988</a>
        <a href="sms:988" className="inline-flex min-h-12 items-center rounded-full border-2 border-plum px-5 font-semibold">Text 988</a>
        <Link href="/help" className="inline-flex min-h-12 items-center px-2 font-semibold text-berry underline">More help</Link>
      </div>
    </aside>
  );
}
