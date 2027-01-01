/**
 * Where a woman first found the app (Suzi, Dec 23 2026): one short link per place we post.
 * Only this label is kept, in our own database. Never quiz answers, never sent to ad or analytics tools.
 */
export const SOURCES = {
  msg: "MSG Facebook group",
  group: "Facebook group (4k)",
  fb: "Personal Facebook",
  ig: "Instagram",
  email: "Email",
  podcast: "Podcast",
  tiktok: "TikTok",
} as const;
export type SourceKey = keyof typeof SOURCES;
export const SOURCE_COOKIE = "mm_src";
export const SOURCE_MAX_AGE = 90 * 86400;
export const isSourceKey = (v: unknown): v is SourceKey => typeof v === "string" && Object.hasOwn(SOURCES, v);
