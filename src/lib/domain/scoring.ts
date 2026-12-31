import { FOCUS_ORDER, type FocusKey } from "@/content/focuses";
import type { QuizVersion } from "@/content/quiz";
import { SAFETY_ITEM_IDS } from "@/content/quiz";

/** One answer per category. "not_answered" means she never reached or skipped it. */
export type CategoryAnswer =
  | { status: "answered"; selected: string[] }
  | { status: "none" | "not_applicable" | "prefer_not" | "not_answered" };

export type QuizResponses = Partial<Record<FocusKey, CategoryAnswer>>;

export type RankedResult = { focus: FocusKey; score: number; selected: string[] };

/**
 * Legacy scoring, kept as specified: selected / scored items in that category × 100, rounded.
 * Zero, skipped, none/NA/prefer-not categories are excluded. Ties keep legacy category order.
 * Returns at most 3. Scores are for ordering only and must never be shown as severity.
 */
export function rankResponses(quiz: QuizVersion, responses: QuizResponses, max = 3): RankedResult[] {
  const results: RankedResult[] = [];
  for (const category of quiz.categories) {
    const answer = responses[category.key];
    if (!answer || answer.status !== "answered") continue;
    const validIds = new Set(category.items.map((i) => i.id));
    const selected = [...new Set(answer.selected)].filter((id) => validIds.has(id));
    if (selected.length === 0 || category.items.length === 0) continue;
    const score = Math.round((selected.length / category.items.length) * 100);
    results.push({ focus: category.key, score, selected });
  }
  results.sort((a, b) => b.score - a.score || FOCUS_ORDER.indexOf(a.focus) - FOCUS_ORDER.indexOf(b.focus));
  return results.slice(0, max);
}

/** Validates untrusted input (e.g. from the browser) against a quiz version. Drops anything unknown. */
export function sanitizeResponses(quiz: QuizVersion, raw: unknown): QuizResponses {
  const out: QuizResponses = {};
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  for (const category of quiz.categories) {
    const a = r[category.key] as { status?: unknown; selected?: unknown } | undefined;
    if (!a || typeof a !== "object") continue;
    if (a.status === "answered" && Array.isArray(a.selected)) {
      const valid = new Set(category.items.map((i) => i.id));
      const selected = [...new Set(a.selected.filter((x): x is string => typeof x === "string" && valid.has(x)))];
      out[category.key] = selected.length ? { status: "answered", selected } : { status: "not_answered" };
    } else if (a.status === "none" || a.status === "not_applicable" || a.status === "prefer_not" || a.status === "not_answered") {
      out[category.key] = { status: a.status };
    }
  }
  return out;
}

export function needsSafetyResources(responses: QuizResponses): boolean {
  return Object.values(responses).some(
    (a) => a?.status === "answered" && a.selected.some((id) => SAFETY_ITEM_IDS.has(id)),
  );
}

export function selectedLabels(quiz: QuizVersion, result: RankedResult): string[] {
  const cat = quiz.categories.find((c) => c.key === result.focus);
  if (!cat) return [];
  return result.selected.map((id) => { const i = cat.items.find((x) => x.id === id); return i?.short ?? i?.label; }).filter((x): x is string => !!x);
}
