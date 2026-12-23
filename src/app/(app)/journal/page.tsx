import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/server/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { saveJournalEntry, deleteJournalEntry, addSampleJournalEntries } from "@/server/actions/journal";
import { Button, ButtonLink, Card, Hint, Lock, PageTitle } from "@/components/ui";
import { env } from "@/lib/env";
import { JournalForm } from "./journal-form";

export const metadata: Metadata = { title: "Journal" };

const SCALE_TEXT = {
  symptom: ["", "1 · Mild", "2", "3", "4", "5 · Intense"],
  wellness: ["", "1 · Low", "2", "3", "4", "5 · Excellent"],
};
const TYPE_LABEL = { symptom: "Symptom", mood: "Mood", energy: "Energy", sleep: "Sleep" } as const;

type Entry = { id: string; entry_type: keyof typeof TYPE_LABEL; label: string | null; scale_value: number; occurred_at: string; note: string | null };

export default async function Journal({ searchParams }: PageProps<"/journal">) {
  const v = await requireViewer();
  const { saved, deleted, error, edit } = await searchParams;
  const plus = hasPlusFeatures(v.tier);
  const sb = await supabaseServer();
  const { data } = await sb.from("journal_entries").select("id, entry_type, label, scale_value, occurred_at, note").eq("user_id", v.userId).order("occurred_at", { ascending: false }).limit(200);
  const entries = (data ?? []) as Entry[];
  const editing = typeof edit === "string" ? entries.find((e) => e.id === edit) : undefined;
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: v.timezone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="My private journal">Only you can see this. Not your experts, not Menowave staff.</PageTitle>

      {!plus && (
        <Card tone="mist">
          <p className="flex items-center gap-2 font-semibold"><Lock /> The journal is part of Plus</p>
          <p className="mt-2">Log symptoms, mood, energy and sleep in seconds, and see your history in one private place. Helpful when you talk with your healthcare provider.</p>
          <ButtonLink href="/upgrade?from=journal" className="mt-4">See Plus</ButtonLink>
          {entries.length > 0 && <Hint>Your earlier entries are saved below. You can read, export or delete them any time.</Hint>}
        </Card>
      )}

      {saved && (
        <div role="status" className="flex flex-col gap-3 rounded-2xl bg-sea p-4">
          <p className="font-medium">Saved. Only you can see it. 💜</p>
          <ButtonLink href="/momentum" className="w-full">Next step: see my progress →</ButtonLink>
        </div>
      )}
      {deleted && <p role="status" className="rounded-2xl bg-sea p-3 font-medium">Deleted.</p>}
      {error && <p role="alert" className="rounded-2xl bg-blush p-3 font-medium text-berry-dark">Please choose what you&apos;re logging and a number from 1 to 5.</p>}

      {plus && (
        <Card tone="blush">
          <h2 className="mb-1 text-[1.36rem]">{editing ? "Edit entry" : "Add an entry"}</h2>
          {env.syntheticOnly && <Hint>Beta: please log made-up sample entries, not your real symptoms.</Hint>}
          <JournalForm action={saveJournalEntry} entry={editing} />
        </Card>
      )}

      {plus && env.syntheticOnly && entries.length === 0 && (
        <form action={addSampleJournalEntries}>
          <Button type="submit" variant="secondary" className="w-full">Fill with sample entries</Button>
        </form>
      )}

      <section aria-labelledby="hist-h" className="flex flex-col gap-3">
        <h2 id="hist-h" className="text-[1.42rem]">History</h2>
        {entries.length === 0 && <p className="text-muted">No entries yet. Your history will show up here.</p>}
        {entries.map((e) => (
          <div key={e.id} className="rounded-2xl border border-line p-4">
            <p className="text-[0.85rem] text-muted">{fmt.format(new Date(e.occurred_at))}</p>
            <p className="font-semibold">
              {e.entry_type === "symptom" ? e.label : TYPE_LABEL[e.entry_type]}
              <span className="ml-2 font-normal text-muted">
                {e.entry_type === "symptom" ? "Intensity " : ""}
                {(e.entry_type === "symptom" ? SCALE_TEXT.symptom : SCALE_TEXT.wellness)[e.scale_value]}
              </span>
            </p>
            {e.note && <p className="mt-1 whitespace-pre-wrap">{e.note}</p>}
            <div className="mt-2 flex gap-4">
              {plus && <Link href={`/journal?edit=${e.id}`} className="inline-flex min-h-10 items-center text-[0.9rem] font-semibold text-berry underline">Edit</Link>}
              <form action={deleteJournalEntry}>
                <input type="hidden" name="id" value={e.id} />
                <button className="min-h-10 text-[0.9rem] font-semibold text-muted underline">Delete</button>
              </form>
            </div>
          </div>
        ))}
        {entries.length > 0 && <a href="/api/export" className="min-h-12 py-3 font-semibold text-berry underline">Download my data</a>}
      </section>
    </div>
  );
}
