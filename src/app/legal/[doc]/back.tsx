"use client";
import { useRouter, useSearchParams } from "next/navigation";

/** Goes back to where she was in the app (her quiz answers stay saved), or home if she arrived here directly. */
export function BackToApp() {
  const router = useRouter();
  const fromApp = useSearchParams().get("back") === "1";
  return (
    <button
      type="button"
      onClick={() => {
        if (fromApp && window.history.length > 1) router.back();
        else router.push("/");
      }}
      className="inline-flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-berry px-5 font-semibold text-white"
    >
      <span aria-hidden>←</span> Back to the app
    </button>
  );
}
