import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/server/viewer";
import { deleteAccount } from "@/server/actions/account";
import { Button, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Delete my account" };

export default async function DeletePage({ searchParams }: PageProps<"/account/delete">) {
  await requireViewer();
  const { error } = await searchParams;
  return (
    <form action={deleteAccount} className="flex flex-col gap-5">
      <PageTitle title="Delete my account and data">
        This permanently deletes your account, results, Actions, history and journal. It can&apos;t be undone. Any Plus subscription is canceled.
      </PageTitle>
      <a href="/api/export" className="min-h-12 py-3 font-semibold text-berry underline">Download my data first</a>
      {error && <p role="alert" className="rounded-xl bg-blush p-3 text-berry-dark">Please type DELETE to confirm.</p>}
      <label className="flex flex-col gap-1">
        <span className="font-medium">Type DELETE to confirm</span>
        <input name="confirm" autoComplete="off" className="min-h-12 rounded-2xl border-2 border-line px-4" />
      </label>
      <Button type="submit">Permanently delete everything</Button>
      <Link href="/account" className="min-h-12 py-3 text-center font-medium text-berry underline">Keep my account</Link>
    </form>
  );
}
