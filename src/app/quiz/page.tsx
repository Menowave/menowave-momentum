import type { Metadata } from "next";
import { PublicShell } from "@/components/shell";
import { QuizFlow } from "./quiz-flow";
import { env } from "@/lib/env";
import { getViewer } from "@/server/viewer";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Your Take Back quiz" };

export default async function QuizPage({ searchParams }: PageProps<"/quiz">) {
  const viewer = await getViewer();
  // Already set up (e.g. she pressed Back from Today): don't show her an empty quiz, take her home.
  if (viewer?.cycle && (await searchParams).retake !== "1") redirect("/today");
  return (
    <PublicShell>
      <QuizFlow showSample={env.syntheticOnly} accountEmail={viewer?.email ?? null} />
    </PublicShell>
  );
}
