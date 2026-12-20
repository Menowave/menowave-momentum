import type { Metadata } from "next";
import { PublicShell } from "@/components/shell";
import { getViewer } from "@/server/viewer";
import { ResultsView } from "./results-view";

export const metadata: Metadata = { title: "Your results" };

export default async function ResultsPage() {
  const v = await getViewer();
  return (
    <PublicShell signedIn={!!v}>
      <ResultsView signedIn={!!v} serverRanked={v?.rankedFocuses ?? []} hasProfileName={!!v?.firstName} firstName={v?.firstName ?? null} />
    </PublicShell>
  );
}
