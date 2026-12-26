// Suzi's 3 colors = 3 states (Dec 20 2026). A missed day is simply blank.
export const STATE = {
  done: { cls: "bg-[#6c6499] border-[#6c6499] text-white", mark: "✓", word: "done" },
  freeze: { cls: "bg-[#8fdde6] border-[#8fdde6] text-[#1d4f56]", mark: "❄", word: "streak freeze" },
  rest: { cls: "bg-[#efb7c7] border-[#efb7c7] text-[#6b2a40]", mark: "☾", word: "rest day" },
} as const;
export type State = keyof typeof STATE | null;
