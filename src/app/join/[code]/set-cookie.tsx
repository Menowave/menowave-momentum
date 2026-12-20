"use client";
import { useEffect } from "react";

/** Remembers the invite on this device until she has an account (survives the quiz and sign-in). */
export function BetaCookie({ code, days, name }: { code: string; days: number; name: string }) {
  useEffect(() => {
    document.cookie = `${name}=${encodeURIComponent(code)}; path=/; max-age=${days * 86400}; samesite=lax; secure`;
  }, [code, days, name]);
  return null;
}
