import type { Metadata } from "next";
import { PublicShell } from "@/components/shell";
import { HelpNow } from "@/components/help-now";
import { PageTitle, StagingFlag } from "@/components/ui";
import { getViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Get help" };

export default async function Help() {
  const v = await getViewer();
  return (
    <PublicShell signedIn={!!v}>
      <PageTitle title="Get help now" />
      <div className="flex flex-col gap-5">
        <HelpNow />
        <section className="rounded-3xl bg-mist p-5">
          <h2 className="text-[1.36rem]">When to talk to a clinician soon</h2>
          <p className="mt-2">This app can&apos;t assess symptoms. Please contact a healthcare professional promptly about:</p>
          <ul className="mt-2 list-disc pl-6">
            <li>Any bleeding after menopause (12 months or more without a period)</li>
            <li>Very heavy bleeding, or bleeding that worries you</li>
            <li>Symptoms that are new, severe or getting worse</li>
            <li>Chest pain, trouble breathing, or signs of a stroke: call 911</li>
          </ul>
        </section>
        <StagingFlag>This safety copy is a draft and needs review by a clinician on the Menowave team before launch.</StagingFlag>
      </div>
    </PublicShell>
  );
}
