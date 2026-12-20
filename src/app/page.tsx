import Link from "next/link";
import { PublicShell } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { ExpertAvatar, WaveMark } from "@/components/brand";
import { EXPERTS } from "@/content/experts";
import { getViewer } from "@/server/viewer";
import { LogoIntro } from "@/components/logo-intro";

/** Her after-state, in her words. Desires, never promises (no outcome claims). */
const WANTS: [string, string][] = [
  ["😴", "Sleep through the night and wake up ready"],
  ["💪", "Feel strong and capable in your body"],
  ["🌿", "Feel calm, clear and in control"],
  ["⚡", "Have energy for the people and things you love"],
];

const HEADLINE = "Midlife is your Take Back Season."; // Suzi's pick, Dec 20 2026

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

      <section className="relative -mx-5 flex flex-col items-center gap-6 overflow-hidden px-5 pb-10 pt-8 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_60%_at_15%_0%,var(--color-sea)_0%,transparent_70%),radial-gradient(80%_55%_at_95%_10%,var(--color-blush)_0%,transparent_70%),linear-gradient(to_bottom,transparent_70%,#ffffff_100%)]" />
        <span className="rounded-full bg-white/80 p-4 shadow-[0_12px_32px_-16px_rgba(43,38,54,0.4)]">
          <WaveMark size={56} />
        </span>
        <div>
          <h1 className="text-[2.2rem] leading-[1.08] sm:text-[2.5rem]">{HEADLINE}</h1>
          <p className="mt-3 font-display text-[1.3rem] font-semibold text-berry">Feel like yourself again.</p>
          <p className="mx-auto mt-3 max-w-md text-[1.1rem]">
            More energy. Better sleep. A body that feels like yours. Choose the one thing you want back most, and we&apos;ll help you take it back, one small step at a time.
          </p>
        </div>
        <ButtonLink href={viewer ? "/today" : "/quiz"} className="w-full sm:w-auto sm:px-10">
          {viewer ? "Go to my next step" : "I'm ready to feel like me again"}
        </ButtonLink>
        <p className="-mt-2 text-[0.9rem] text-muted">2 minutes · Free · No card needed</p>
      </section>

      <section aria-labelledby="seen-heading" className="rounded-[1.75rem] bg-mist p-6 text-center">
        <h2 id="seen-heading" className="text-[1.3rem]">Not sure what&apos;s happening to your body? You&apos;re in the right place.</h2>
        <p className="mx-auto mt-3 max-w-md">
          Perimenopause, menopause, postmenopause. Nobody explained any of it. You&apos;re not crazy, you&apos;re not alone, and you don&apos;t have to push through anymore.
        </p>
      </section>

      <section aria-labelledby="want-heading">
        <h2 id="want-heading" className="text-center text-[1.3rem]">What do you want to take back?</h2>
        <ul className="mt-5 grid gap-3">
          {WANTS.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-4 rounded-[1.5rem] border border-line/70 bg-white p-4 text-left shadow-[0_6px_24px_-18px_rgba(43,38,54,0.35)]">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sea text-[1.3rem]">{icon}</span>
              <span className="font-medium">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-heading" className="mt-10">
        <h2 id="how-heading" className="text-center text-[1.3rem]">As easy as 1, 2, 3</h2>
        <ol className="mt-5 grid gap-3">
          {[
            ["🎯", "One Take Back Target", "The one thing you want back first. Not everything at once."],
            ["🗓️", "Two months", "60 days to feel the difference small steps make."],
            ["✅", "Three simple Actions", "A few minutes a day. Tap the circle and you're done."],
          ].map(([n, t, d]) => (
            <li key={t} className="flex items-start gap-4 rounded-[1.5rem] bg-mist p-4 text-left">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[1.3rem]">{n}</span>
              <span>
                <span className="block font-display font-semibold">{t}</span>
                <span className="block text-[0.95rem] text-muted">{d}</span>
              </span>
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
        <h2 id="proof-heading" className="mt-4 text-[1.2rem]">Every step is designed by women who get it</h2>
        <p className="mx-auto mt-2 max-w-md text-[0.98rem] text-muted">
          Your plan comes from {EXPERTS.length} Menowave menopause experts, so the small things you do each day are the ones that count.
        </p>
        <Link href="/experts" className="mt-2 inline-flex min-h-12 items-center font-medium text-berry underline underline-offset-4">
          Meet the women behind your plan
        </Link>
      </section>

      <div className="mt-8 flex flex-col items-center gap-3">
        <ButtonLink href={viewer ? "/today" : "/quiz"} className="w-full sm:w-auto sm:px-10">
          {viewer ? "Go to my next step" : "I'm ready to feel like me again"}
        </ButtonLink>
        <p className="text-[0.85rem] text-muted">The quiz is educational, not a diagnosis.</p>
      </div>
    </PublicShell>
  );
}
