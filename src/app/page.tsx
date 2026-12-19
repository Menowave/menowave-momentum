import { PublicShell } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { FounderPhotos } from "@/components/brand";
import { getViewer } from "@/server/viewer";

export default async function Welcome({ searchParams }: PageProps<"/">) {
  const viewer = await getViewer();
  const { deleted } = await searchParams;
  return (
    <PublicShell signedIn={!!viewer}>
      {deleted && (
        <p role="status" className="mb-4 rounded-2xl bg-sea p-4">Your account and data have been deleted.</p>
      )}
      <section className="flex flex-col items-center gap-6 pt-4 text-center">
        <FounderPhotos />
        <div>
          <h1 className="text-[1.9rem] sm:text-[2.1rem]">Midlife is your Take Back Season.</h1>
          <p className="mt-3 text-[1.1rem]">
            Find what matters most to you right now. Get your personalized results and your first Expert Fix free.
          </p>
          <p className="mt-2 font-medium text-berry">You&apos;re not crazy. You don&apos;t have to figure menopause out alone.</p>
        </div>
        <ButtonLink href={viewer ? "/today" : "/quiz"} className="w-full sm:w-auto">
          {viewer ? "Go to My Momentum" : "Find My Focus"}
        </ButtonLink>
        <p className="text-[0.9rem] text-muted">
          About 2 minutes. No card needed. This quiz is educational, not a diagnosis.
        </p>
      </section>
    </PublicShell>
  );
}
