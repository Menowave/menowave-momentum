import "server-only";
import { SUPPORT_EMAIL } from "@/content/links";

/**
 * Tells the founders a Club/MEC access request came in, so it never sits unseen.
 * Sends through Resend's API from the verified app.menowave.org sender. Does nothing (and never
 * blocks her request) until RESEND_API_KEY is set in Vercel.
 * Only the program and membership email are sent: never health data.
 */
export async function notifyAccessRequest(input: { program: "club" | "mec"; membershipEmail: string; accountEmail: string }) {
  const key = process.env.RESEND_API_KEY;
  // Goes to Menowave's official inbox (Suzi, Dec 20 2026). ACCESS_NOTIFY_TO can override.
  const to = (process.env.ACCESS_NOTIFY_TO || SUPPORT_EMAIL).split(",").map((s) => s.trim()).filter(Boolean);
  if (!key) {
    console.warn("notifyAccessRequest: RESEND_API_KEY not set; request saved but nobody was emailed");
    return false;
  }
  const name = input.program === "club" ? "The Club" : "MEC";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Menopause Momentum <noreply@app.menowave.org>",
        to,
        subject: `New ${name} access request`,
        text: `Someone asked to turn on the Plus included with ${name}.\n\nMembership email: ${input.membershipEmail}\nApp account email: ${input.accountEmail}\n\nCheck they're a member in Skool, then grant access with scripts/grant-access.mjs. We told her 1 to 3 business days.`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("notifyAccessRequest failed", res.status);
    return res.ok;
  } catch (e) {
    console.error("notifyAccessRequest error", (e as Error).message);
    return false;
  }
}
