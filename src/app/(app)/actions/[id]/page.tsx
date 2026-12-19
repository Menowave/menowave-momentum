import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireViewer } from "@/server/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { updateAction } from "@/server/actions/momentum";
import { freqOf, type ActionRow } from "@/server/momentum";
import { templateByKey } from "@/content/focuses";
import { ActionFields } from "@/components/action-fields";
import { Button, Card, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Edit Action" };

export default async function EditAction({ params, searchParams }: PageProps<"/actions/[id]">) {
  const { id } = await params;
  const { error } = await searchParams;
  const v = await requireViewer();
  const sb = await supabaseServer();
  const { data } = await sb.from("actions").select("*").eq("id", id).eq("user_id", v.userId).neq("status", "archived").maybeSingle();
  if (!data) notFound();
  const a = data as ActionRow;
  const tmpl = a.template_key ? templateByKey(a.template_key) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageTitle eyebrow={a.kind === "personal" ? "My personal Action" : "Expert Action"} title="Edit this Action">
        Lower the goal, change the days, or reword it. Doable beats perfect.
      </PageTitle>
      {error && <p role="alert" className="rounded-xl bg-blush p-3 text-berry-dark">Please give your Action a name and how often.</p>}
      <form action={updateAction} className="flex flex-col gap-5">
        <input type="hidden" name="id" value={a.id} />
        <Card tone={a.kind === "personal" ? "blush" : "sea"}>
          {tmpl && <p className="mb-3 text-[0.95rem]">{tmpl.howTo}</p>}
          <ActionFields label={a.label} frequency={freqOf(a)} target={{ value: a.target_value, unit: a.target_unit }} suggestedRange={tmpl?.suggestedRange} />
        </Card>
        <Button type="submit" name="intent" value="save">Save changes</Button>
      </form>
      <form action={updateAction} className="flex flex-col gap-3 border-t border-line pt-5">
        <input type="hidden" name="id" value={a.id} />
        <h2 className="text-[1.1rem]">Other options</h2>
        {a.status === "paused" ? (
          <Button type="submit" name="intent" value="resume" variant="secondary">Resume this Action</Button>
        ) : (
          <Button type="submit" name="intent" value="pause" variant="secondary">Pause for now</Button>
        )}
        {tmpl && <Button type="submit" name="intent" value="reset" variant="secondary">Go back to the expert&apos;s suggestion</Button>}
        <Button type="submit" name="intent" value="remove" variant="ghost">Remove this Action (your history is kept)</Button>
      </form>
      <Link href="/today" className="min-h-12 py-3 text-center font-medium text-berry underline">Back to Today</Link>
    </div>
  );
}
