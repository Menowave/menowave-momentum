import type { Metadata } from "next";
import { requireViewer } from "@/server/viewer";
import { requestProgramAccess } from "@/server/actions/account";
import { Button, Hint, PageTitle, ButtonLink } from "@/components/ui";
import { DOUBLE_PAY_NOTE } from "@/content/links";

export const metadata: Metadata = { title: "Activate included access" };

export default async function Access({ searchParams }: PageProps<"/account/access">) {
  const v = await requireViewer();
  const { sent, error } = await searchParams;
  if (sent)
    return (
      <div className="flex flex-col gap-4">
        <PageTitle title="Thanks, we've got it" />
        <p>We&apos;ll check your membership and turn on your included access, within 1 to 3 business days. You don&apos;t need to do anything else.</p>
        <p className="rounded-xl bg-white/70 p-3 text-[0.95rem]">{DOUBLE_PAY_NOTE}</p>
        <ButtonLink href="/today" className="w-full">Back to my next step</ButtonLink>
      </div>
    );
  return (
    <form action={requestProgramAccess} className="flex flex-col gap-5">
      <PageTitle title="Activate my included access">Paying Club and MEC members get Plus included. We check every request by hand.</PageTitle>
      <p className="rounded-xl bg-white/70 p-3 text-[0.95rem]">{DOUBLE_PAY_NOTE}</p>
      {error && <p role="alert" className="rounded-xl bg-blush p-3 text-berry-dark">Please choose your program and enter a valid email.</p>}
      <fieldset className="flex flex-col gap-2">
        <legend className="font-medium">Which program are you in?</legend>
        <label className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-line px-4 has-[:checked]:border-berry">
          <input type="radio" name="program" value="club" required className="h-5 w-5 accent-berry" /> The Club by Menowave (Skool)
        </label>
        <label className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-line px-4 has-[:checked]:border-berry">
          <input type="radio" name="program" value="mec" className="h-5 w-5 accent-berry" /> MEC by Menowave
        </label>
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Email you use for that membership</span>
        <input type="email" name="membership_email" defaultValue={v.email} required className="min-h-12 rounded-2xl border-2 border-line px-4" />
        <Hint>If it&apos;s different from this account&apos;s email, that&apos;s fine. We&apos;ll match it by hand.</Hint>
      </label>
      <Button type="submit">Send my request</Button>
    </form>
  );
}
