import Link from "next/link";
import { LEGAL } from "@/content/links";
import type { ReactNode } from "react";
import { Wordmark } from "./brand";
import { env } from "@/lib/env";
import { NavLink } from "./nav-link";

export function BetaBanner() {
  if (!env.syntheticOnly) return null;
  return (
    <div role="note" className="bg-white/50 px-4 py-1.5 text-center text-[0.8rem] text-muted">
      <strong className="font-semibold">Beta preview.</strong> Please use sample answers, not your own health information.
    </div>
  );
}

/** onSignIn: already on the sign-in page, so no "Sign in" link that goes nowhere. */
export function PublicShell({ children, signedIn = false, onSignIn = false }: { children: ReactNode; signedIn?: boolean; onSignIn?: boolean }) {
  return (
    <>
      <BetaBanner />
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-5 pb-3 pt-6">
        <Link href="/" aria-label="Menopause Momentum home">
          <Wordmark />
        </Link>
        {!onSignIn && (
        <Link href={signedIn ? "/today" : "/signin"} className="min-h-12 shrink-0 whitespace-nowrap px-2 py-3 font-medium text-berry underline-offset-4 hover:underline">
          {signedIn ? "My Momentum" : "Sign in"}
        </Link>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-xl flex-1 px-5 pb-12">
        {children}
      </main>
      <Footer />
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <BetaBanner />
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-5 pb-3 pt-6">
        <Link href="/today" aria-label="Today">
          <Wordmark />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-xl flex-1 px-5 pb-32">
        {children}
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-linen/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl grid-cols-4">
          <li><NavLink href="/today" label="Today" icon="today" /></li>
          <li><NavLink href="/momentum" label="My Momentum" icon="momentum" /></li>
          <li><NavLink href="/journal" label="Journal" icon="journal" /></li>
          <li><NavLink href="/account" label="Account" icon="account" /></li>
        </ul>
      </nav>
    </>
  );
}

function Footer() {
  return (
    <footer className="mx-auto w-full max-w-xl px-5 pb-8 text-[0.85rem] text-muted">
      <p>
        {/* Crisis line lives on the Calm guide (Suzi, Dec 20 2026), not on every screen. */}
        Menopause Momentum is education and support, not medical care or a diagnosis.{" "}
        <a href={LEGAL.privacy} className="text-berry underline">Privacy</a> ·{" "}
        <a href={LEGAL.terms} className="text-berry underline">Terms</a>
      </p>
    </footer>
  );
}
