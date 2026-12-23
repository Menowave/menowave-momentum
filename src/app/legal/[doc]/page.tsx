import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEGAL_DOCS, type LegalDoc } from "@/content/links";
import { Suspense } from "react";
import { BackToApp } from "./back";

const isDoc = (d: string): d is LegalDoc => d in LEGAL_DOCS;

export async function generateMetadata({ params }: PageProps<"/legal/[doc]">): Promise<Metadata> {
  const { doc } = await params;
  return { title: isDoc(doc) ? LEGAL_DOCS[doc].title : "Not found" };
}

/** A legal document shown inside the app, with a way back that never leaves her stranded. */
export default async function LegalPage({ params }: PageProps<"/legal/[doc]">) {
  const { doc } = await params;
  if (!isDoc(doc)) notFound();
  const d = LEGAL_DOCS[doc];
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-linen/95 px-4 py-3 shadow-[0_8px_20px_-16px_rgba(90,82,135,0.6)] backdrop-blur-md">
        <Suspense fallback={<span className="inline-flex min-h-12 w-40 rounded-full bg-berry" />}><BackToApp /></Suspense>
        <h1 className="min-w-0 truncate text-[1.15rem] font-semibold">{d.title}</h1>
      </div>
      <iframe
        title={d.title}
        src={`https://drive.google.com/file/d/${d.drive}/preview`}
        className="w-full flex-1 border-0 bg-white"
        style={{ minHeight: "calc(100dvh - 9rem)" }}
      />
      <p className="px-5 py-3 text-center text-[0.85rem] text-muted">
        Trouble seeing it? <a href={d.web} className="text-berry underline">Open it on menowave.org</a>
      </p>
    </main>
  );
}
