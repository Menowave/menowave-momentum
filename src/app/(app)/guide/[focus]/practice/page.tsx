import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOnboarded } from "@/server/viewer";
import { openFix } from "@/server/fixes";
import { FOCUSES, isFocusKey } from "@/content/focuses";
import { CalmReset } from "./calm-reset";

export const metadata: Metadata = { title: "The Calm Body Reset" };

/** Adrianne's 3-minute practice, inside the app, one step at a time. */
export default async function Practice({ params }: PageProps<"/guide/[focus]/practice">) {
  const { focus: key } = await params;
  if (!isFocusKey(key)) notFound();
  const v = await requireOnboarded();
  const access = await openFix(v, key);
  const hasInApp = FOCUSES[key].fix.media.some((m) => m.kind === "practice" && m.url === `/guide/${key}/practice`);
  if (!access.allowed || !hasInApp) notFound();
  return <CalmReset back={`/guide/${key}`} />;
}
