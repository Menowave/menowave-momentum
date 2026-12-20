/** Beta check-ins (Suzi, Dec 20 2026). Short on purpose: 5 questions, about 2 minutes. */
export type Question =
  | { id: string; kind: "scale"; label: string; min: number; max: number; low: string; high: string }
  | { id: string; kind: "choice"; label: string; options: string[] }
  | { id: string; kind: "text"; label: string; optional?: boolean };

export const SURVEYS: Record<"day3" | "day14", { title: string; intro: string; questions: Question[] }> = {
  day3: {
    title: "How's it going so far?",
    intro: "5 quick questions. Be brutally honest, it helps every woman who comes after you.",
    questions: [
      { id: "easy", kind: "scale", label: "How easy was it to get started?", min: 1, max: 5, low: "Confusing", high: "So easy" },
      { id: "guide", kind: "choice", label: "Did your Momentum Guide help?", options: ["Yes", "A little", "Not really", "Haven't opened it"] },
      { id: "liked", kind: "text", label: "What do you like most so far?" },
      { id: "confused", kind: "text", label: "What confused or annoyed you?" },
      { id: "other", kind: "text", label: "Anything else?", optional: true },
    ],
  },
  day14: {
    title: "Two weeks in. Tell us the truth.",
    intro: "5 questions. As a thank-you, you get a free month when we launch.",
    questions: [
      { id: "recommend", kind: "scale", label: "How likely are you to recommend it to a friend?", min: 0, max: 10, low: "Not at all", high: "Absolutely" },
      { id: "pay", kind: "choice", label: "Would you pay $9.99 a month for Plus?", options: ["Yes", "Maybe", "No"] },
      { id: "worth", kind: "text", label: "What would make it worth paying for?" },
      { id: "best", kind: "text", label: "What was the best part?" },
      { id: "change", kind: "text", label: "What's one thing you'd change?" },
    ],
  },
};
