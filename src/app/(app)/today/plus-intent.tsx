"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { INTENT_COOKIE } from "@/content/intent";

/** Came from a "Get Plus" link and has just finished sign-up: take her to Plus, once. */
export function PlusIntent({ go }: { go: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!new RegExp(`(?:^|; )${INTENT_COOKIE}=plus`).test(document.cookie)) return;
    document.cookie = `${INTENT_COOKIE}=; path=/; max-age=0`;
    if (go) router.replace("/upgrade?from=link");
  }, [router, go]);
  return null;
}
