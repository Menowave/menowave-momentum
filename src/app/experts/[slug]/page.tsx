import { notFound } from "next/navigation";
import Link from "next/link";
import { expertBySlug, displayName } from "@/content/experts";
import { FOCUSES, FOCUS_ORDER } from "@/content/focuses";
import { PublicShell } from "@/components/shell";
import { ExpertAvatar } from "@/components/brand";
import { StagingFlag } from "@/components/ui";
import { getViewer } from "@/server/viewer";

export default async function ExpertProfile({ params }: PageProps<"/experts/[slug]">) {
  const { slug } = await params;
  const e = expertBySlug(slug);
  if (!e) notFound();
  const v = await getViewer();
  const leads = FOCUS_ORDER.filter((k) => FOCUSES[k].lead === slug);
  const supports = FOCUS_ORDER.filter((k) => FOCUSES[k].supporting.includes(slug));
  return (
    <PublicShell signedIn={!!v}>
      <article className="flex flex-col gap-4 pt-2">
        <ExpertAvatar expert={e} size={112} />
        <div>
          <h1 className="text-[2.01rem]">{displayName(e)}</h1>
          <p className="text-muted">{e.role}</p>
        </div>
        <p>{e.bio}</p>
        {(leads.length > 0 || supports.length > 0) && (
          <p className="text-[0.95rem]">
            {leads.length > 0 && <>Leads <strong>{leads.map((k) => FOCUSES[k].title).join(", ")}</strong>. </>}
            {supports.length > 0 && <>Supports {supports.map((k) => FOCUSES[k].shortLabel).join(", ")}.</>}
          </p>
        )}
        {e.links.length > 0 && (
          <ul className="flex flex-wrap gap-3">
            {e.links.map((l) => (
              <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-semibold text-berry underline">{l.label}</a></li>
            ))}
          </ul>
        )}
        {!e.photo && <StagingFlag>Approved headshot not uploaded yet.{e.reviewNote ? ` ${e.reviewNote}` : ""}</StagingFlag>}
        {e.photo && e.reviewNote && <StagingFlag>{e.reviewNote}</StagingFlag>}
        <Link href="/experts" className="min-h-12 py-3 font-medium text-berry underline">All experts</Link>
      </article>
    </PublicShell>
  );
}
