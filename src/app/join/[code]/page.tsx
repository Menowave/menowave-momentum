import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { WaveMark } from "@/components/brand";
import { getViewer } from "@/server/viewer";
import Link from "next/link";
import { BETA, betaOpen, enrollBeta, isBetaCode } from "@/server/beta";
import { BetaCookie } from "./set-cookie";

export const metadata: Metadata = { title: "You're invited" };

/** Private beta invite (Suzi, Dec 20 2026). A wrong code is just a 404. */
export default async function Join({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  if (!isBetaCode(code)) notFound();
  const v = await getViewer();
  if (!betaOpen())
    return (
      <PublicShell signedIn={!!v}>
        <section className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
          <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">Private beta</p>
          <h1 className="text-[2.2rem] leading-[1.1]">Our beta has closed. Thank you for wanting to help!</h1>
          <p className="max-w-sm text-muted">You can still take the free quiz and start with the free version any time.</p>
          <Link href="/" className="min-h-12 py-3 font-semibold text-berry underline">Go to Menopause Momentum</Link>
        </section>
      </PublicShell>
    );
  // Signed in already (she came back through the link): count her as a tester right here.
  if (v) await enrollBeta(v.userId);
  return (
    <PublicShell signedIn={!!v}>
      <BetaCookie code={code} days={30} name={BETA.cookie} />
      <section className="flex min-h-[70vh] flex-col items-center justify-center gap-5 text-center">
        <span className="rounded-full bg-white/70 p-5 shadow-[0_20px_40px_-24px_rgba(90,82,135,0.55)]"><WaveMark size={48} /></span>
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">Private beta</p>
        <h1 className="text-[2.6rem] leading-[1.05]">{v?.cycle ? "Welcome back! You're all set." : "You're one of our first testers."}</h1>
        <p className="max-w-sm text-[1.1rem] text-muted">You&apos;ll start on the free version. When you&apos;re ready, answer Survey 1 about your first impressions and Plus turns on, free through January 31. After you&apos;ve tried Plus, Survey 2 asks what you think of it. Use it like it&apos;s yours and tell us honestly what helped and what didn&apos;t.</p>
        <ButtonLink href={v?.cycle ? "/momentum" : v ? "/today" : "/quiz"} className="mt-2 min-h-14 w-full">{v?.cycle ? "Go to My Momentum" : v ? "Start my beta" : "I'm ready to feel like me again"}</ButtonLink>
        {!v && (
          <p className="text-[1rem]">
            Already started?{" "}
            <Link href={`/signin?next=${encodeURIComponent(`/join/${code}`)}`} className="inline-flex min-h-12 items-center font-semibold text-berry underline underline-offset-4">Sign in with your email</Link>
          </p>
        )}
        <p className="text-[0.85rem] text-muted">No card needed. Nothing renews.</p>
      </section>
    </PublicShell>
  );
}
