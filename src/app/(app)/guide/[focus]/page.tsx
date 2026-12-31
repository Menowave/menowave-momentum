import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { openFix } from "@/server/fixes";
import { FOCUSES, isFocusKey } from "@/content/focuses";
import { expertBySlug, displayName } from "@/content/experts";
import { ButtonLink, Card, Lock, StagingFlag } from "@/components/ui";
import { ExpertAvatar } from "@/components/brand";
import { MarkFixSeen } from "./seen";
import { HelpNow } from "@/components/help-now";
import { NO_HORMONES, hormoneFreeOn } from "@/content/no-hormones";

export const metadata: Metadata = { title: "Momentum Guide" };

export default async function FixViewer({ params }: PageProps<"/guide/[focus]">) {
  const { focus: key } = await params;
  if (!isFocusKey(key)) notFound();
  const v = await requireOnboarded();
  const focus = FOCUSES[key];
  const lead = expertBySlug(focus.lead)!;
  const access = await openFix(v, key);

  if (!access.allowed) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-[1.89rem]">{focus.fix.title}</h1>
        <Card tone="mist">
          <p className="flex items-center gap-2 font-semibold"><Lock /> This Momentum Guide is part of Plus</p>
          <p className="mt-2">
            {access.reason === "free-used"
              ? "Your free account includes one Momentum Guide, and you've already opened yours. Plus unlocks all the Momentum Guides matched to your results."
              : "This Momentum Guide isn't one of your matched results yet. Retake the quiz or change your Take Back Target to see it."}
          </p>
          <ButtonLink href="/upgrade?from=fix" className="mt-4">See Plus</ButtonLink>
        </Card>
        <Link href="/today" className="min-h-12 py-3 font-medium text-berry underline">Back to Today</Link>
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-5">
      <MarkFixSeen focus={focus.key} />
      <header>
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">Momentum Guide · {focus.title}</p>
        <h1 className="mt-1 text-[2.01rem]">{focus.fix.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <ExpertAvatar expert={lead} size={52} />
          <div>
            <p className="font-semibold">{displayName(lead)}</p>
            <p className="text-[0.9rem] text-muted">{lead.role}</p>
          </div>
        </div>
      </header>

      <p className="text-[1.1rem]">{focus.fix.summary}</p>

      {focus.fix.media.map((m, i) =>
        m.kind === "video" ? (
          <video key={m.url} controls playsInline preload="metadata" className="aspect-video w-full rounded-[1.75rem] bg-plum" aria-label={`${focus.fix.title} video`}>
            {/* Faster copy from our own address first; the browser falls back to the original if it fails (Dec 30 2026). */}
            {m.fast && <source src={m.fast} type="video/mp4" />}
            <source src={m.url} type="video/mp4" />
            Your browser can&apos;t play this video. <a href={m.url}>Open the video</a>.
          </video>
        ) : (
          <Card key={m.url} tone="mist">
            <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">
              {m.kind === "pdf" ? "Your guide (PDF)" : `Guided practice · ${m.minutes} min`}
            </p>
            <p className="mt-1 font-display text-[1.2rem] font-semibold">{m.label}</p>
            <p className="mt-1 text-[0.95rem] text-muted">
              {m.kind === "pdf" ? "Opens right here in the app, with a button to come back." : m.url.startsWith("/") ? "Right here in the app, one step at a time. Find a quiet spot and give yourself a few minutes." : "Opens in a new tab. Find a quiet spot and give yourself a few minutes."}
            </p>
            {m.kind === "pdf" ? (
              <Link href={`/guide/${key}/read/${i}`} className="mt-3 inline-flex min-h-12 items-center justify-center rounded-full bg-berry px-6 py-3 font-semibold text-white hover:bg-berry-dark">
                Open my guide
              </Link>
            ) : m.url.startsWith("/") ? (
              <Link href={m.url} className="mt-3 inline-flex min-h-12 items-center justify-center rounded-full bg-berry px-6 py-3 font-semibold text-white hover:bg-berry-dark">
                Start the practice
              </Link>
            ) : (
              <a href={m.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-12 items-center justify-center rounded-full bg-berry px-6 py-3 font-semibold text-white hover:bg-berry-dark">
                Start the practice
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </Card>
        ),
      )}

      <Card tone="sea">
        <h2 className="font-sans text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">Do this today</h2>
        <p className="mt-2 text-[1.05rem]">{focus.fix.doToday}</p>
      </Card>

      {focus.fix.media.some((m) => m.kind === "video") && (
        <StagingFlag>Captions aren&apos;t confirmed for this video yet.</StagingFlag>
      )}

      <ButtonLink href="/today">I&apos;m done. What&apos;s next?</ButtonLink>
      {hormoneFreeOn() && <ButtonLink href="/no-hormones" variant="secondary">{NO_HORMONES.button} →</ButtonLink>}

      {/* The one place the 988/911 crisis line shows (Suzi, Dec 20 2026). Results also show it if her answers call for it. */}
      {focus.key === "nervous" && <HelpNow />}
    </article>
  );
}
