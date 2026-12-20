import type { Metadata } from "next";
import { PublicShell } from "@/components/shell";
import { Button, Hint } from "@/components/ui";
import { requireViewer } from "@/server/viewer";
import { saveProfileBasics } from "@/server/actions/onboarding";
import { REFERRAL_SOURCES } from "@/content/quiz";

export const metadata: Metadata = { title: "A little about you" };

export default async function ProfileStep() {
  const v = await requireViewer();
  return (
    <PublicShell signedIn>
      <form action={saveProfileBasics} className="flex flex-col gap-5 pt-4">
        <div>
          <h1 className="text-[2.01rem]">Your results are saved.</h1>
          <p className="mt-2">One quick thing so we can greet you properly. Everything here is optional.</p>
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-medium">What should we call you?</span>
          <input name="first_name" defaultValue={v.firstName ?? ""} autoComplete="given-name" maxLength={60} className="min-h-12 rounded-2xl border-2 border-line px-4 focus:border-berry" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">How did you hear about us? (optional)</span>
          <select name="referral_source" defaultValue="" className="min-h-12 rounded-2xl border-2 border-line bg-white px-4">
            <option value="">Choose one</option>
            {REFERRAL_SOURCES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="flex items-start gap-3 rounded-2xl bg-mist p-4">
          <input type="checkbox" name="marketing_consent" className="mt-1 h-6 w-6 shrink-0 accent-berry" />
          <span>
            Yes, send me occasional tips and news from Menowave by email.
            <Hint>Separate from your account emails. Unsubscribe any time. We never send your answers or journal.</Hint>
          </span>
        </label>
        <Button type="submit">Continue</Button>
      </form>
    </PublicShell>
  );
}
