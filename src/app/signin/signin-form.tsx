"use client";
import { useEffect, useState } from "react";
import { loadDraft } from "@/lib/draft";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Button, Hint } from "@/components/ui";
import { LEGAL } from "@/content/links";

/** Carries her beta invite inside the email link, so it still counts if the link opens in another browser. */
function betaParam() {
  const m = document.cookie.match(/(?:^|; )mm_beta=([^;]+)/);
  const s = document.cookie.match(/(?:^|; )mm_src=([^;]+)/);
  const i = /(?:^|; )mm_intent=plus/.test(document.cookie);
  return (m ? `&b=${m[1]}` : "") + (s ? `&s=${s[1]}` : "") + (i ? "&i=plus" : "");
}

export function SignInForm({ next, linkError }: { next: string; linkError: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkError ? "That sign-in link expired or was already used. Enter your email for a new code." : null);
  const saving = next.startsWith("/onboarding");
  // She already typed her email in the quiz; don't make her type it twice.
  useEffect(() => {
    const e = loadDraft().email;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (e) setEmail((cur) => cur || e);
  }, []);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Please enter a valid email address.");
    setBusy(true);
    setError(null);
    // Implicit flow for the email: the link then works in ANY browser (phones often open it in Gmail's
    // in-app browser), unlike the default PKCE link, which only works in the browser that asked for it.
    const mailer = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await mailer.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}${betaParam()}` },
    });
    setBusy(false);
    if (error) {
      setError(
        error.status === 429
          ? "We've sent too many sign-in emails for now. Please wait about an hour, then try again. If you already have an email from us, you can still use it."
          : "We couldn't send your code. Please check your email address and try again.",
      );
      return;
    }
    setStage("code");
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) return setError("That code didn't work. Check it and try again, or send a new one.");
    router.replace(next);
    router.refresh();
  };

  return (
    <div className="pt-4">
      <h1 className="text-[2.01rem]">{saving ? "Save your results" : "Sign in"}</h1>
      {stage === "email" ? (
        <form onSubmit={sendCode} className="mt-4 flex flex-col gap-4" noValidate>
          <p>{saving ? "Enter your email and we'll send you a sign-in code. That's your account. No password to remember." : "Enter your email and we'll send you a sign-in code."}</p>
          <label className="flex flex-col gap-1">
            <span className="font-medium">Email</span>
            <input
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 rounded-2xl border-2 border-line px-4 text-[1rem] focus:border-berry"
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-blush p-3 font-medium text-berry-dark">{error}</p>}
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send my code"}</Button>
          <p className="text-center text-[0.85rem] text-muted">
            By continuing you agree to our <a href={LEGAL.terms} className="text-berry underline">Terms</a>,{" "}
            <a href={LEGAL.privacy} className="text-berry underline">Privacy Policy</a> and{" "}
            <a href={LEGAL.healthNotice} className="text-berry underline">Health Data Notice</a>.
          </p>
          <Hint>We&apos;ll only email you about your account unless you choose otherwise. Your quiz answers are never emailed.</Hint>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-4 flex flex-col gap-4">
          <p>
            We sent an email to <strong>{email}</strong>. It can take a minute.
          </p>
          <p className="rounded-2xl bg-blush p-3 font-semibold">📩 Don&apos;t see it? Check your spam or promotions folder. It&apos;s from Menopause Momentum.</p>
          <p className="rounded-2xl bg-mist p-3 text-[0.95rem]">
            Enter the code from the email below. Or tap the sign-in link in the email. That works too, even if it opens in your email app.
          </p>
          <label className="flex flex-col gap-1">
            <span className="font-medium">Sign-in code</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="min-h-12 rounded-2xl border-2 border-line px-4 text-[1.3rem] tracking-[0.3em] focus:border-berry"
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-blush p-3 font-medium text-berry-dark">{error}</p>}
          <Button type="submit" disabled={busy || code.length < 6}>{busy ? "Checking…" : "Continue"}</Button>
          <Button type="button" variant="ghost" onClick={() => { setStage("email"); setCode(""); }}>
            Use a different email or send a new code
          </Button>
        </form>
      )}
    </div>
  );
}
