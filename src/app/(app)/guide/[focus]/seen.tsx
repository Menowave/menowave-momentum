"use client";
import { useEffect } from "react";

/** Remembers on this device that she has opened this Fix, so Today can move her to the next step. */
export function MarkFixSeen({ focus }: { focus: string }) {
  useEffect(() => {
    document.cookie = `mm_fix_seen_${focus}=1; path=/; max-age=31536000; samesite=lax; secure`;
  }, [focus]);
  return null;
}
