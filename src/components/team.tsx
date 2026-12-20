import Link from "next/link";
import { expertBySlug, displayName } from "@/content/experts";
import type { Focus } from "@/content/focuses";
import { ExpertAvatar } from "./brand";

export function TeamCard({ focus }: { focus: Focus }) {
  const lead = expertBySlug(focus.lead)!;
  const supporting = focus.supporting.map(expertBySlug).filter((e) => !!e);
  return (
    <section aria-labelledby="team-h" className="rounded-3xl bg-mist p-5">
      <h2 id="team-h" className="text-[1.53rem]">You&apos;re in good hands</h2>
      <p className="mt-1 text-muted">{focus.teamBlurb}</p>
      <Link href={`/experts/${lead.slug}`} className="mt-4 flex items-center gap-4 rounded-2xl bg-white p-4 hover:ring-2 hover:ring-lavender">
        <ExpertAvatar expert={lead} size={64} />
        <div>
          <p className="text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">Lead expert</p>
          <p className="font-semibold">{displayName(lead)}</p>
          <p className="text-[0.9rem] text-muted">{lead.role}</p>
        </div>
      </Link>
      {supporting.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {supporting.map((e) => (
            <li key={e.slug}>
              <Link href={`/experts/${e.slug}`} className="flex min-h-12 items-center gap-3 rounded-2xl px-2 py-1 hover:bg-white">
                <ExpertAvatar expert={e} size={40} />
                <span>
                  <span className="font-medium">{displayName(e)}</span>
                  <span className="block text-[0.85rem] text-muted">{e.role}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/experts" className="mt-3 inline-block min-h-12 py-3 font-semibold text-berry underline">Meet all 14 experts</Link>
    </section>
  );
}
