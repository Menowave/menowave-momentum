import type { Metadata } from "next";
import { requireOnboarded } from "@/server/viewer";
import { FOCUSES, FOCUS_ORDER } from "@/content/focuses";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { chooseFocus } from "@/server/actions/onboarding";
import { Button, Hint, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Change my Take Back Target" };

export default async function ChangeFocus({ searchParams }: PageProps<"/focus/change">) {
  const v = await requireOnboarded();
  const { error } = await searchParams;
  const plus = hasPlusFeatures(v.tier);
  const ranked = v.rankedFocuses.filter((f) => f !== v.cycle.focus);
  const others = plus ? FOCUS_ORDER.filter((f) => f !== v.cycle.focus && !ranked.includes(f)) : [];
  const options = ranked.length || others.length ? [...ranked, ...others] : FOCUS_ORDER.filter((f) => f !== v.cycle.focus);

  return (
    <form action={chooseFocus} className="flex flex-col gap-5">
      <PageTitle title="What are you taking back now?">
        Your history, streak and your own Action stay with you. Your Aligned Actions for {FOCUSES[v.cycle.focus].shortLabel} will be archived, not deleted.
      </PageTitle>
      {typeof error === "string" && <p role="alert" className="rounded-xl bg-blush p-3 text-berry-dark">{error}</p>}
      <Hint>Choose one, then confirm below.</Hint>
      <div className="flex flex-col gap-3">
        {options.map((k, i) => (
          <label key={k} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line p-4 has-[:checked]:border-berry has-[:checked]:bg-blush">
            <input type="radio" name="focus" value={k} required className="h-6 w-6 accent-berry" />
            <span>
              <span className="font-semibold">{FOCUSES[k].title}</span>
              {i < ranked.length && <span className="block text-[0.85rem] text-muted">From your last results</span>}
            </span>
          </label>
        ))}
      </div>
      <Button type="submit">Yes, switch my target</Button>
    </form>
  );
}
