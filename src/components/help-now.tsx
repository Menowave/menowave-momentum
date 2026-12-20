import Link from "next/link";

/** DRAFT safety copy. Needs clinical/expert review. Always free, never behind a paywall. */
export function HelpNow({ compact = false }: { compact?: boolean }) {
  return (
    <aside aria-label="Help is available" className="rounded-3xl border-2 border-teal bg-sea p-5">
      <h2 className="text-[1.36rem]">If you&apos;re feeling low or hopeless, you deserve support right now.</h2>
      {!compact && (
        <p className="mt-2">
          You can call or text <strong>988</strong> (Suicide &amp; Crisis Lifeline, US) any time, day or night. If you&apos;re in danger, call <strong>911</strong>.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-3">
        <a href="tel:988" className="inline-flex min-h-12 items-center rounded-full bg-plum px-5 font-semibold text-white">Call 988</a>
        <a href="sms:988" className="inline-flex min-h-12 items-center rounded-full border-2 border-plum px-5 font-semibold">Text 988</a>
        <Link href="/help" className="inline-flex min-h-12 items-center px-2 font-semibold text-berry underline">More help</Link>
      </div>
    </aside>
  );
}
