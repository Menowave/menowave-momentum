import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/server/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { signOut, updateSettings } from "@/server/actions/account";
import { Button, Card, PageTitle } from "@/components/ui";
import { stripeConfigured } from "@/server/stripe";
import { emailOptedIn } from "@/server/email-choice";
import { EMAIL_OPTIN } from "@/content/consents";
import { COMMUNITY, SUPPORT_EMAIL, LEGAL } from "@/content/links";

export const metadata: Metadata = { title: "Account" };

const TIER_NAME = { free: "Free", plus: "Plus", club: "The Club by Menowave (includes Plus)", mec: "MEC by Menowave (includes Club and Plus)" };

export default async function Account({ searchParams }: PageProps<"/account">) {
  const v = await requireViewer();
  const { saved, billing } = await searchParams;
  const sb = await supabaseServer();
  const [{ data: profile }, { data: requests }, optedIn] = await Promise.all([
    sb.from("profiles").select("first_name, marketing_consent").eq("id", v.userId).single(),
    sb.from("access_requests").select("program, status, created_at").eq("user_id", v.userId).order("created_at", { ascending: false }),
    v.email ? emailOptedIn(v.email) : false,
  ]);
  const stripeSub = v.memberships.find((m) => m.source === "stripe" && ["active", "trialing", "past_due"].includes(m.status));
  const pending = (requests ?? []).filter((r) => r.status === "pending");

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Account" />
      {saved && <p role="status" className="rounded-2xl bg-sea p-3 font-medium">Saved.</p>}

      <Card tone="mist">
        <h2 className="text-[1.36rem]">My plan</h2>
        <p className="mt-1 text-[1.1rem] font-semibold">{TIER_NAME[v.tier]}</p>
        {stripeSub && (
          <p className="mt-1 text-muted">
            {stripeSub.status === "past_due"
              ? "Your last payment didn't go through. Please update your card to keep Plus."
              : stripeSub.cancel_at_period_end && stripeSub.current_period_end
                ? `Ends ${new Date(stripeSub.current_period_end).toLocaleDateString("en-US", { month: "long", day: "numeric" })}. You won't be charged again.`
                : stripeSub.current_period_end
                  ? `Renews ${new Date(stripeSub.current_period_end).toLocaleDateString("en-US", { month: "long", day: "numeric" })} at $9.99/month.`
                  : null}
          </p>
        )}
        <div className="mt-3 flex flex-col gap-2">
          {stripeSub ? (
            <a href="/api/stripe/portal" className="min-h-12 py-3 font-semibold text-berry underline">Manage or cancel my subscription</a>
          ) : null}
          {billing === "not-configured" && <p className="text-[0.9rem] text-muted">Billing isn&apos;t connected in this test environment yet.</p>}
          {!stripeConfigured() && <p className="text-[0.85rem] text-muted">Test environment: payments aren&apos;t connected yet.</p>}
        </div>
      </Card>

      {(v.tier === "free" || v.tier === "plus") && (
        <div className="flex flex-col gap-3">
          {v.tier === "free" && (
            <Link href="/upgrade" className="flex min-h-14 items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-[#7a72a6] to-[#5a5287] px-5 py-3 font-semibold text-white shadow-[0_14px_30px_-16px_rgba(70,63,110,0.75)]">
              <span>Upgrade to Plus <span className="block text-[0.85rem] font-normal opacity-90">Your full 3-Action plan, $9.99/mo</span></span>
              <span aria-hidden>→</span>
            </Link>
          )}
          <a href={COMMUNITY.club.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-[#3fb6c4] to-[#1d8a96] px-5 py-3 font-semibold text-white shadow-[0_14px_30px_-16px_rgba(29,111,120,0.7)]">
            <span>Upgrade to The Club <span className="block text-[0.85rem] font-normal opacity-95">Ask live experts who get menopause. No appointment, no generic advice, and they&apos;ll actually listen!</span></span>
            <span aria-hidden>→</span>
          </a>
          <a href={COMMUNITY.chat.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center font-semibold text-[#156b75] underline underline-offset-4">
            Not sure? Talk to us free for 15 minutes
          </a>
        </div>
      )}

      <Card>
        <h2 className="text-[1.36rem]">Already a paying Club or MEC member? Plus is included.</h2>
        <p className="mt-1">Tell us the email you use there and we&apos;ll verify it within 1 to 3 business days.</p>
        {pending.length > 0 ? (
          <p className="mt-2 rounded-xl bg-sea p-3">We&apos;re checking your {pending.map((p) => (p.program === "club" ? "Club" : "MEC")).join(" and ")} membership. This takes 1 to 3 business days. Questions? Email {SUPPORT_EMAIL}.</p>
        ) : (
          <Link href="/account/access" className="mt-1 inline-block min-h-12 py-3 font-semibold text-berry underline">Activate my included access</Link>
        )}
      </Card>

      {v.tier !== "mec" && (
        <a href={COMMUNITY.mec.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-[#d87b95] to-[#b0476b] px-5 py-3 font-semibold text-white shadow-[0_14px_30px_-16px_rgba(176,71,107,0.7)]">
          <span>Explore MEC <span className="block text-[0.85rem] font-normal opacity-95">The Menopause Empowerment Circle</span></span>
          <span aria-hidden>→</span>
        </a>
      )}

      <Card>
        <h2 className="text-[1.36rem]">My details</h2>
        <form action={updateSettings} className="mt-3 flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-medium">First name</span>
            <input name="first_name" defaultValue={profile?.first_name ?? ""} maxLength={60} className="min-h-12 rounded-2xl border-2 border-line px-4" />
          </label>
          <p className="text-[0.95rem]">Email: <strong>{v.email}</strong></p>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="marketing_consent" defaultChecked={optedIn || !!profile?.marketing_consent} className="mt-1 h-6 w-6 shrink-0 accent-berry" />
            <span>{EMAIL_OPTIN.text}</span>
          </label>
          <Button type="submit" variant="secondary">Save</Button>
        </form>
      </Card>

      <Card>
        <h2 className="text-[1.36rem]">Privacy and data</h2>
        <ul className="mt-2 flex flex-col">
          <li><a href="/api/export" className="inline-flex min-h-12 items-center font-semibold text-berry underline">Download all my data</a></li>
          <li><Link href="/account/delete" className="inline-flex min-h-12 items-center font-semibold text-berry underline">Delete my account and data</Link></li>
          <li><Link href="/experts" className="inline-flex min-h-12 items-center font-semibold text-berry underline">Meet the experts</Link></li>
          <li><Link href="/help" className="inline-flex min-h-12 items-center font-semibold text-berry underline">Crisis resources (988 / 911)</Link></li>
        </ul>
        <p className="mt-2">Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-berry underline">{SUPPORT_EMAIL}</a></p>
        <p className="mt-2 text-[0.95rem]">
          <a href={LEGAL.privacy} className="font-medium text-berry underline">Privacy Policy</a> ·{" "}
          <a href={LEGAL.terms} className="font-medium text-berry underline">Terms</a> ·{" "}
          <a href={LEGAL.healthNotice} className="font-medium text-berry underline">Health Data Notice</a>
        </p>
      </Card>

      <form action={signOut}>
        <Button type="submit" variant="secondary" className="w-full">Sign out</Button>
      </form>
    </div>
  );
}
