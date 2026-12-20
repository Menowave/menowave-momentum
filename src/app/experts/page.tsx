import type { Metadata } from "next";
import Link from "next/link";
import { EXPERTS, displayName } from "@/content/experts";
import { FOCUSES, FOCUS_ORDER } from "@/content/focuses";
import { PublicShell } from "@/components/shell";
import { ExpertAvatar } from "@/components/brand";
import { PageTitle } from "@/components/ui";
import { getViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Meet the experts" };

const focusesFor = (slug: string) => FOCUS_ORDER.filter((k) => FOCUSES[k].lead === slug || FOCUSES[k].supporting.includes(slug)).map((k) => FOCUSES[k].shortLabel);

export default async function Experts({ searchParams }: PageProps<"/experts">) {
  const v = await getViewer();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  const list = EXPERTS.filter((e) => !query || [e.name, e.role, e.credentials ?? "", ...focusesFor(e.slug)].join(" ").toLowerCase().includes(query));
  return (
    <PublicShell signedIn={!!v}>
      <PageTitle title="The women behind your plan">Every step in your plan comes from one of them.</PageTitle>
      <form role="search" className="mb-5 flex gap-2">
        <label className="sr-only" htmlFor="q">Search experts</label>
        <input id="q" name="q" defaultValue={query} placeholder="Search by name or topic, e.g. sleep" className="min-h-12 flex-1 rounded-2xl border-2 border-line px-4" />
        <button className="min-h-12 rounded-full bg-plum px-5 font-semibold text-white">Search</button>
      </form>
      <ul className="flex flex-col gap-3">
        {list.map((e) => (
          <li key={e.slug}>
            <Link href={`/experts/${e.slug}`} className="flex items-center gap-4 rounded-3xl border border-line p-4 hover:border-lavender">
              <ExpertAvatar expert={e} size={56} />
              <div>
                <p className="font-semibold">{displayName(e)}</p>
                <p className="text-[0.9rem] text-muted">{e.role}</p>
                {focusesFor(e.slug).length > 0 && <p className="text-[0.85rem] text-berry">{focusesFor(e.slug).join(" · ")}</p>}
              </div>
            </Link>
          </li>
        ))}
        {list.length === 0 && <li className="text-muted">No experts match that search yet.</li>}
      </ul>
    </PublicShell>
  );
}
