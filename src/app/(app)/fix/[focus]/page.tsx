import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { openFix } from "@/server/fixes";
import { FOCUSES, isFocusKey } from "@/content/focuses";
import { expertBySlug, displayName } from "@/content/experts";
import { ButtonLink, Card, Lock, StagingFlag } from "@/components/ui";
import { ExpertAvatar } from "@/components/brand";

export const metadata: Metadata = { title: "Expert Fix" };

export default async function FixViewer({ params }: PageProps<"/fix/[focus]">) {
  const { focus: key } = await params;
  if (!isFocusKey(key)) notFound();
  const v = await requireOnboarded();
  const focus = FOCUSES[key];
  const lead = expertBySlug(focus.lead)!;
  const access = await openFix(v, key);

  if (!access.allowed) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-[1.6rem]">{focus.fix.title}</h1>
        <Card tone="mist">
          <p className="flex items-center gap-2 font-semibold"><Lock /> This Expert Fix is part of Plus</p>
          <p className="mt-2">
            {access.reason === "free-used"
              ? "Your free account includes one Expert Fix, and you've already opened yours. Plus unlocks all the Fixes matched to your results."
              : "This Fix isn't one of your matched results yet. Retake the quiz or change your focus to see it."}
          </p>
          <ButtonLink href="/upgrade?from=fix" className="mt-4">See Plus</ButtonLink>
        </Card>
        <Link href="/today" className="min-h-12 py-3 font-medium text-berry underline">Back to Today</Link>
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-5">
      <header>
        <p className="text-[0.85rem] font-semibold uppercase tracking-wide text-berry">Expert Fix · {focus.title}</p>
        <h1 className="mt-1 text-[1.7rem]">{focus.fix.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <ExpertAvatar expert={lead} size={52} />
          <div>
            <p className="font-semibold">{displayName(lead)}</p>
            <p className="text-[0.9rem] text-muted">{lead.role}</p>
          </div>
        </div>
      </header>

      <p className="text-[1.1rem]">Here&apos;s one small way to get started.</p>
      <p>{focus.fix.summary}</p>

      <div className="flex aspect-video items-center justify-center rounded-3xl bg-mist p-6 text-center text-muted">
        The video, guide or PDF will play here once the founders confirm the asset and permissions.
      </div>
      <StagingFlag>
        Media type, duration, captions and in-app playback are not verified yet. The current public page is{" "}
        <a href={focus.fix.legacyUrl} className="underline" target="_blank" rel="noopener noreferrer">here</a> for reference.
      </StagingFlag>

      <ButtonLink href="/momentum/setup">Make it yours</ButtonLink>
      <Link href="/today" className="min-h-12 py-3 text-center font-medium text-berry underline">Back to Today</Link>
    </article>
  );
}
