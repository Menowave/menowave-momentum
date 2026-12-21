import type { Metadata } from "next";
import { PublicShell } from "@/components/shell";
import { QuizFlow } from "./quiz-flow";
import { env } from "@/lib/env";
import { getViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Your Take Back quiz" };

export default async function QuizPage() {
  const viewer = await getViewer();
  return (
    <PublicShell>
      <QuizFlow showSample={env.syntheticOnly} accountEmail={viewer?.email ?? null} />
    </PublicShell>
  );
}
