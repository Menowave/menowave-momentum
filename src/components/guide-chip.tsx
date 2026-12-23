import Link from "next/link";
import type { FocusKey } from "@/content/focuses";

/**
 * The one always-there way back to her Momentum Guide (Suzi, Dec 23 2026): same spot near the top of
 * Today and My Momentum, quieter than "Your next step" but never hidden in a menu.
 */
export function GuideChip({ focus }: { focus: FocusKey }) {
  return (
    <Link
      href={`/guide/${focus}`}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-berry/30 bg-white/80 px-4 text-[0.95rem] font-semibold text-berry hover:border-berry"
    >
      <span aria-hidden>📖</span> My Momentum Guide
    </Link>
  );
}
