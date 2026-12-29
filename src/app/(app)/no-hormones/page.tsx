import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOnboarded } from "@/server/viewer";
import { ButtonLink, Card, PageTitle } from "@/components/ui";
import { NO_HORMONES as T, hormoneFreeOn } from "@/content/no-hormones";

export const metadata: Metadata = { title: "Can't use hormone therapy?" };

export default async function NoHormones() {
  if (!hormoneFreeOn()) notFound(); // medical wording waits for Tracy or Mia's approval
  await requireOnboarded();
  return (
    <div className="flex flex-col gap-5">
      <PageTitle eyebrow="Your options" title={T.title}>{T.intro}</PageTitle>
      <Card>
        <h2 className="text-[1.4rem]">{T.askTitle}</h2>
        <ul className="mt-3 flex list-disc flex-col gap-2 pl-5">
          {T.ask.map((a) => <li key={a}>{a}</li>)}
        </ul>
      </Card>
      <Card tone="blush">
        <p className="font-medium">{T.safety}</p>
      </Card>
      <Card tone="sea">
        <h2 className="text-[1.4rem]">{T.appTitle}</h2>
        <p className="mt-2">{T.app}</p>
      </Card>
      <ButtonLink href="/today" className="w-full">Go to my next step</ButtonLink>
      <p className="text-[0.85rem] text-muted">{T.review}</p>
    </div>
  );
}
