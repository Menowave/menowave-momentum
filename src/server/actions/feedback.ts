"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { requireViewer } from "@/server/viewer";
import { SURVEYS } from "@/content/feedback";

export async function submitFeedback(formData: FormData) {
  const v = await requireViewer();
  const survey = String(formData.get("survey") ?? "");
  if (survey !== "day3" && survey !== "day14") redirect("/today");
  const answers: Record<string, string> = {};
  for (const q of SURVEYS[survey].questions) answers[q.id] = String(formData.get(q.id) ?? "").trim().slice(0, 2000);
  const sb = await supabaseServer();
  const { error } = await sb.from("beta_feedback").insert({ user_id: v.userId, survey, answers });
  if (error && !error.message.includes("duplicate")) {
    console.error("submitFeedback", error.message);
    redirect(`/feedback/${survey}?error=1`);
  }
  revalidatePath("/today");
  redirect(`/feedback/${survey}?thanks=1`);
}
