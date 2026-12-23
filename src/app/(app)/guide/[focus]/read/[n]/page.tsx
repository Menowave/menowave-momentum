import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOnboarded } from "@/server/viewer";
import { openFix } from "@/server/fixes";
import { FOCUSES, isFocusKey } from "@/content/focuses";
import { PdfPages } from "./pdf-pages";

export const metadata: Metadata = { title: "Your guide" };

/** Her guide, read inside the app: every page, pinch to zoom, and one clear way back. */
export default async function ReadGuide({ params }: { params: Promise<{ focus: string; n: string }> }) {
  const { focus: key, n } = await params;
  if (!isFocusKey(key)) notFound();
  const v = await requireOnboarded();
  const access = await openFix(v, key);
  const m = FOCUSES[key].fix.media[Number(n)];
  if (!access.allowed || !m || m.kind !== "pdf") notFound();
  const file = `/guide/${key}/file/${n}`;
  return (
    <div className="-mx-5 flex flex-col">
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/80 bg-linen/95 px-4 py-2 backdrop-blur-md">
        <Link href={`/guide/${key}`} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-berry px-4 font-semibold text-white">← Back to my guide</Link>
        <p className="min-w-0 truncate font-display text-[1.1rem]">{m.label}</p>
      </div>
      <PdfPages src={file} title={m.label} original={m.url} />
      <p className="px-5 py-4 text-center text-[0.9rem] text-muted">
        Pinch to zoom. Trouble seeing it? <a href={file} className="font-semibold text-berry underline">Open the PDF</a>
      </p>
    </div>
  );
}
