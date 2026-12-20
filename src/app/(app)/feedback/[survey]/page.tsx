import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireViewer } from "@/server/viewer";
import { SURVEYS } from "@/content/feedback";
import { submitFeedback } from "@/server/actions/feedback";
import { Button, ButtonLink, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Beta check-in" };

export default async function Feedback({ params, searchParams }: PageProps<"/feedback/[survey]">) {
  await requireViewer();
  const { survey } = await params;
  const { thanks, error } = await searchParams;
  if (survey !== "day3" && survey !== "day14") notFound();
  const s = SURVEYS[survey];
  if (thanks)
    return (
      <div className="flex flex-col gap-4">
        <PageTitle eyebrow="Beta check-in" title="Thank you. Truly." >You just made this better for every woman who comes next. 💜</PageTitle>
        <ButtonLink href="/today" className="w-full">Back to my next step</ButtonLink>
      </div>
    );
  return (
    <form action={submitFeedback} className="flex flex-col gap-6">
      <input type="hidden" name="survey" value={survey} />
      <PageTitle eyebrow="Beta check-in" title={s.title}>{s.intro}</PageTitle>
      {error && <p role="alert" className="rounded-xl bg-blush p-3">That didn&apos;t save. Please try again.</p>}
      {s.questions.map((q) => (
        <fieldset key={q.id} className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">{q.label}{q.kind === "text" && q.optional ? " (optional)" : ""}</legend>
          {q.kind === "scale" && (
            <>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i).map((n) => (
                  <label key={n} className="flex h-12 min-w-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-line bg-white/80 px-3 has-[:checked]:border-berry has-[:checked]:bg-mist">
                    <input type="radio" name={q.id} value={n} required className="sr-only" />
                    {n}
                  </label>
                ))}
              </div>
              <div className="flex justify-between text-[0.85rem] text-muted"><span>{q.low}</span><span>{q.high}</span></div>
            </>
          )}
          {q.kind === "choice" &&
            q.options.map((o) => (
              <label key={o} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-white/80 px-4 has-[:checked]:border-berry">
                <input type="radio" name={q.id} value={o} required className="h-5 w-5 accent-berry" /> {o}
              </label>
            ))}
          {q.kind === "text" && <textarea name={q.id} rows={3} maxLength={2000} required={!q.optional} className="rounded-2xl border-2 border-line bg-white px-4 py-3" />}
        </fieldset>
      ))}
      <Button type="submit" className="min-h-14 w-full">Send my feedback</Button>
    </form>
  );
}
