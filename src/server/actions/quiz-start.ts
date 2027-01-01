"use server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Adds 1 to today's anonymous quiz-start count. Nothing about her is sent or kept. Never blocks the quiz. */
export async function countQuizStart(): Promise<void> {
  try {
    const { error } = await supabaseAdmin().rpc("count_quiz_start");
    if (error) console.warn("countQuizStart skipped:", error.message); // e.g. the table isn't set up yet
  } catch {}
}
