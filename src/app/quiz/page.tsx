import type { Metadata } from "next";
import { PublicShell } from "@/components/shell";
import { QuizFlow } from "./quiz-flow";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Find My Focus" };

export default function QuizPage() {
  return (
    <PublicShell>
      <QuizFlow showSample={env.syntheticOnly} />
    </PublicShell>
  );
}
