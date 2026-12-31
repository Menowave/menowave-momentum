import "server-only";

/**
 * "Your next step is ready" (Suzi approved, Dec 30 2026): one email after she finishes her FIRST quiz,
 * with a plain link back into the app. Privacy rule: it never names symptoms, scores, answers or her
 * Take Back Target, not in the subject, the preview line, the body or the link. The app promises
 * "We never email your quiz answers." Sent from the app's own Resend sender (not GHL).
 */
export const RESULTS_EMAIL_SUBJECT = "Your next step is ready";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function resultsEmail(input: { firstName: string | null; siteUrl: string }) {
  const name = (input.firstName ?? "").trim().slice(0, 40);
  const hi = name ? `Hi ${name},` : "Hi,";
  const url = `${input.siteUrl.replace(/\/$/, "")}/today`;
  const text = `${hi}\n\nYour results are saved and waiting for you. Tap here to see them and start your first step:\n${url}\n\nMenopause Momentum by Menowave`;
  const html = `<!doctype html><html><body style="margin:0;background:#faf6f4;font-family:Helvetica,Arial,sans-serif;color:#2c2540">
<div style="display:none;max-height:0;overflow:hidden">Your results are saved and waiting for you.</div>
<div style="max-width:480px;margin:0 auto;padding:32px 24px">
<p style="font-size:17px;line-height:1.5;margin:0 0 16px">${esc(hi)}</p>
<p style="font-size:17px;line-height:1.5;margin:0 0 24px">Your results are saved and waiting for you. Tap here to see them and start your first step.</p>
<p style="margin:0 0 32px"><a href="${url}" style="display:inline-block;background:#5a5287;color:#ffffff;text-decoration:none;font-weight:600;font-size:17px;padding:14px 28px;border-radius:999px">See my next step</a></p>
<p style="font-size:13px;color:#7a7290;margin:0">Menopause Momentum by Menowave</p>
</div></body></html>`;
  return { subject: RESULTS_EMAIL_SUBJECT, text, html, url };
}

export async function sendResultsEmail(input: { to: string; userId: string; firstName: string | null; siteUrl: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !input.to) return false;
  const m = resultsEmail(input);
  const api = process.env.RESULTS_EMAIL_TEST_URL || "https://api.resend.com/emails"; // tests only: a local catcher
  try {
    const res = await fetch(api, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `results-ready/${input.userId}` },
      body: JSON.stringify({ from: "Menopause Momentum <noreply@app.menowave.org>", to: [input.to], subject: m.subject, text: m.text, html: m.html }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("sendResultsEmail failed", res.status);
    return res.ok;
  } catch (e) {
    console.error("sendResultsEmail error", (e as Error).message);
    return false;
  }
}
