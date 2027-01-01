"use client";
import { CURRENT_QUIZ } from "@/content/quiz";
import type { QuizResponses } from "@/lib/domain/scoring";
import type { StageKey } from "@/content/stage";

/**
 * Quiz answers live only in this browser until she creates an account and saves.
 * Nothing about her answers is sent to the server before then. (Her name, email and marketing choices are,
 * through captureLead, so we can send her results; never her answers.)
 */
const KEY = `mm.quiz.${CURRENT_QUIZ.version}`;
/** name/stage: undefined = not asked yet, null = she skipped it. */
export type Consent = { at: string; version: string };
export type Draft = { step: number; responses: QuizResponses; focus: string | null; finished: boolean; name?: string | null; stage?: StageKey | null; consent?: Consent; email?: string; emailOptIn?: boolean; smsSaved?: boolean; counted?: boolean };

export function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { step: 0, responses: {}, focus: null, finished: false, ...JSON.parse(raw) };
  } catch {}
  return { step: 0, responses: {}, focus: null, finished: false };
}
export function saveDraft(d: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}
export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
