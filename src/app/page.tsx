import Link from "next/link";
import { PublicShell } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { ExpertAvatar, WaveMark } from "@/components/brand";
import { EXPERTS } from "@/content/experts";
import { getViewer } from "@/server/viewer";
import { LogoIntro } from "@/components/logo-intro";

/** Her after-state, in her words. Desires, never promises (no outcome claims). */
// Jen + Suzi approved copy, Dec 20 2026 ("New wording for Jen" doc). Real moments, not symptom lists.
const WANTS: [string, string][] = [
  ["👖", "Feel like you in your body again, even in the jeans that stopped fitting"],
  ["😴", "Sleep through the night instead of lying awake at 3 a.m. stressing"],
  ["🌿", "Get through a hard day without snapping at someone you love"],
  ["⚡", "Have energy left for your people at the end of the day"],
  ["💬", "Finish your sentences without forgetting what you were saying"],
];

/** Jan 1 2027 (Suzi): sell the quiz, fewer words, more buttons. New women: "Help me feel better now". */
function Cta({ viewer, className }: { viewer: boolean; className?: string }) {
  return (
    <ButtonLink href={viewer ? "/today" : "/quiz"} className={className}>
      {viewer ? "Go to my next step" : "Help me feel better now"}
    </ButtonLink>
  );
}

// Top of the page (Suzi's order): small "If you're like us…", the pain line, then the headline as the payoff.

export default async function Welcome({ searchParams }: PageProps<"/">) {
  const viewer = await getViewer();
  const { deleted } = await searchParams;
  const faces = EXPERTS.filter((e) => e.slug !== "stephanie-rimka").slice(0, 6);
  return (
    <PublicShell signedIn={!!viewer}>
      {!viewer && <LogoIntro />}
      {deleted && (
        <p role="status" className="mb-4 rounded-2xl bg-sea p-4">Your account and data have been deleted.</p>
      )}

      <section className="flex min-h-[70vh] flex-col items-center justify-center gap-5 pb-10 pt-2 text-center">
        <span className="hidden rounded-full bg-white/70 p-5 shadow-[0_20px_40px_-24px_rgba(90,82,135,0.55)] sm:inline-flex">
          <WaveMark size={52} />
        </span>
        <div>
          <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">If you&apos;re like us…</p>
          <p className="mx-auto mt-3 max-w-md text-[1.12rem] text-muted">
            The menopause years took your sleep, your patience and a few pieces of you.
          </p>
          <h1 className="mt-5 text-[2.9rem] leading-[1.02] sm:text-[3.3rem]">
            Midlife is your <em className="text-berry">Take Back</em> Season.
          </h1>
          {!viewer && (
            <>
              {/* Suzi's line, Jan 1 2027: weight/belly is what women bring up most. */}
              <p className="mx-auto mt-4 max-w-md text-[1.2rem] font-semibold">
                Wide awake at 3 a.m., belly fat that won&apos;t budge, snapping at everyone. What is happening to me?!
              </p>
              <p className="mx-auto mt-2 max-w-md text-[1.05rem]">
                Take our free 2-minute quiz and know exactly what to do to feel like you again, starting today.
              </p>
            </>
          )}
        </div>
        <Cta viewer={!!viewer} className="mt-2 min-h-14 w-full text-[1.05rem] sm:w-auto sm:px-10" />
        <p className="-mt-2 text-[0.85rem] text-muted">Free · 2 minutes · No card needed</p>
      </section>

      <section aria-labelledby="seen-heading" className="py-6 text-center">
        <h2 id="seen-heading" className="text-[2rem]">Doing everything right and still don&apos;t feel like you?</h2>
        <p className="mx-auto mt-3 max-w-md">
          Jeans that stopped fitting. A lost word at work. This can start years before your last period, and no one told you. The quiz helps it make sense.
        </p>
      </section>

      <section aria-labelledby="want-heading">
        <h2 id="want-heading" className="text-center text-[1.53rem]">What do you want back?</h2>
        <ul className="mt-5 grid gap-3">
          {WANTS.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-4 rounded-[1.5rem] border border-white bg-white/75 p-4 text-left shadow-[0_10px_30px_-24px_rgba(47,36,64,0.45)]">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sea text-[1.3rem]">{icon}</span>
              <span className="font-medium">{text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-center">
          <Cta viewer={!!viewer} className="w-full sm:w-auto sm:px-10" />
        </div>
      </section>

      <section aria-labelledby="how-heading" className="mt-10">
        <h2 id="how-heading" className="text-center text-[1.53rem]">Your free quiz, in 2 minutes</h2>
        <ol className="mt-5 grid gap-3">
          {[
            ["📝", "Tap what you've been feeling. No wrong answers."],
            ["💡", "See where to start, in plain words, and why."],
            ["✅", "Get one small step from our experts to do today."],
          ].map(([n, d]) => (
            <li key={d} className="flex items-center gap-4 rounded-[1.5rem] border border-white bg-white/60 p-4 text-left">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[1.3rem]">{n}</span>
              <span className="text-[0.98rem]">{d}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="proof-heading" className="mt-10 text-center">
        <div aria-hidden className="flex justify-center -space-x-3">
          {faces.map((e) => (
            <span key={e.slug} className="rounded-full ring-4 ring-white">
              <ExpertAvatar expert={e} size={48} />
            </span>
          ))}
        </div>
        <h2 id="proof-heading" className="mt-4 text-[1.42rem]">Built by women who have been exactly where you are</h2>
        <p className="mx-auto mt-2 max-w-md text-[0.98rem] text-muted">Every step comes from our team of experts, who get what this season is like.</p>
        <Link href="/experts" className="mt-2 inline-flex min-h-12 items-center font-medium text-berry underline underline-offset-4">
          Meet the women behind your plan
        </Link>
      </section>

      <div className="mt-8 flex flex-col items-center gap-3">
        <Cta viewer={!!viewer} className="w-full sm:w-auto sm:px-10" />
        <p className="text-[0.85rem] text-muted">The quiz is educational, not a diagnosis.</p>
      </div>
    </PublicShell>
  );
}
