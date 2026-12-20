import Link from "next/link";
import { PublicShell } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { ExpertAvatar, FounderPhotos } from "@/components/brand";
import { EXPERTS } from "@/content/experts";
import { getViewer } from "@/server/viewer";

export default async function Welcome({ searchParams }: PageProps<"/">) {
  const viewer = await getViewer();
  const { deleted } = await searchParams;
  const faces = EXPERTS.filter((e) => e.photo && e.slug !== "suzi-barrett" && e.slug !== "jennifer-gilliland").slice(0, 5);
  return (
    <PublicShell signedIn={!!viewer}>
      {deleted && (
        <p role="status" className="mb-4 rounded-2xl bg-sea p-4">Your account and data have been deleted.</p>
      )}
      <section className="relative -mx-5 flex flex-col items-center gap-7 overflow-hidden px-5 pb-10 pt-6 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_50%_0%,var(--color-sea)_0%,#ffffff_60%),radial-gradient(60%_40%_at_100%_100%,var(--color-blush)_0%,transparent_70%)]" />
        <FounderPhotos />
        <div>
          <h1 className="text-[2rem] leading-[1.12] sm:text-[2.3rem]">Midlife is your Take Back Season.</h1>
          <p className="mx-auto mt-4 max-w-md text-[1.1rem]">
            Find what matters most to you right now. Get your personalized results and your first Expert Fix free.
          </p>
          <p className="mt-3 font-medium text-berry">You&apos;re not crazy. You don&apos;t have to figure menopause out alone.</p>
        </div>
        <ButtonLink href={viewer ? "/today" : "/quiz"} className="w-full sm:w-auto sm:px-10">
          {viewer ? "Go to My Momentum" : "Find My Focus"}
        </ButtonLink>
        <p className="-mt-2 text-[0.9rem] text-muted">
          About 2 minutes. No card needed. This quiz is educational, not a diagnosis.
        </p>
      </section>

      <section aria-labelledby="team-heading" className="mt-2 rounded-[1.75rem] bg-mist px-5 py-6 text-center">
        <div className="flex justify-center -space-x-3">
          {faces.map((e) => (
            <span key={e.slug} className="rounded-full ring-4 ring-mist">
              <ExpertAvatar expert={e} size={52} />
            </span>
          ))}
        </div>
        <h2 id="team-heading" className="mt-4 text-[1.25rem]">A team of {EXPERTS.length} Menowave experts</h2>
        <p className="mt-2 text-[0.98rem] text-muted">
          Dietitians, nurse practitioners, a sleep physician, trainers, counselors and coaches, matched to what you want to take back.
        </p>
        <Link href="/experts" className="mt-3 inline-flex min-h-12 items-center font-medium text-berry underline underline-offset-4">
          Meet the experts
        </Link>
      </section>

      <section aria-labelledby="how-heading" className="mt-8">
        <h2 id="how-heading" className="text-center text-[1.25rem]">As easy as 1, 2, 3</h2>
        <ol className="mt-5 grid gap-3">
          {[
            ["1", "One focus", "Pick the one thing you want to take back first."],
            ["2", "Two months", "Give it 60 days. Small steps, done often, add up."],
            ["3", "Three simple Actions", "Tap the circle when you're done. That's it."],
          ].map(([n, t, d]) => (
            <li key={n} className="flex items-start gap-4 rounded-[1.5rem] border border-line/70 bg-white p-4 text-left">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sea font-display text-[1.1rem] font-semibold text-plum">{n}</span>
              <span>
                <span className="block font-display font-semibold">{t}</span>
                <span className="block text-[0.95rem] text-muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </PublicShell>
  );
}
