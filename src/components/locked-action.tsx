"use client";
import Link from "next/link";
import { useRef } from "react";
import { Lock } from "@/components/ui";

/**
 * Free members see their 2 expert Action slots, grayed out. Tapping one explains the upgrade in a
 * few honest words (wording approved by Suzi, Dec 20 2026). No outcome promises.
 */
export function LockedActionSlot({ n, expert, children }: { n: number; expert: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="flex w-full items-center gap-4 rounded-3xl border border-dashed border-line bg-white/40 p-4 text-left opacity-80 hover:opacity-100"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-line text-muted"><Lock /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-muted">Action {n} from {expert}</span>
          <span className="block text-[0.85rem] text-muted">Tap to unlock</span>
          {children}
        </span>
      </button>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="m-auto w-[min(92vw,26rem)] rounded-[2rem] border border-white bg-linen p-0 text-plum shadow-2xl backdrop:bg-plum/40 backdrop:backdrop-blur-sm"
      >
        <div className="flex flex-col gap-3 p-6 text-center">
          <p aria-hidden className="text-[2rem]">🙌</p>
          <h2 className="text-[1.8rem] leading-tight">{expert} designed 2 Aligned Actions for your Target.</h2>
          <p className="text-muted">No deciding, just doing. Edit them any time ✏️</p>
          <Link href="/upgrade?from=locked" className="mt-2 inline-flex min-h-14 items-center justify-center rounded-full bg-berry px-6 font-semibold text-white">
            Unlock with Plus · $9.99/mo
          </Link>
          <button type="button" onClick={() => ref.current?.close()} className="min-h-12 font-medium text-berry underline underline-offset-4">Maybe later</button>
        </div>
      </dialog>
    </>
  );
}
