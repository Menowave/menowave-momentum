import "server-only";

/** The only fields GoHighLevel ever receives. Never add quiz answers, symptoms, results or targets here. */
export type GhlLead = {
  first_name: string;
  email: string;
  phone: string;
  email_marketing_opt_in: boolean;
  email_opt_in_at: string;
  sms_opt_in: boolean;
  sms_opt_in_at: string;
  sms_consent_text: string;
  source: "Menopause Momentum app";
};
export const GHL_FIELDS: (keyof GhlLead)[] = [
  "first_name", "email", "phone", "email_marketing_opt_in", "email_opt_in_at", "sms_opt_in", "sms_opt_in_at", "sms_consent_text", "source",
];

export type LeadRow = {
  email: string;
  first_name: string | null;
  phone: string | null;
  email_opt_in: boolean;
  email_opt_in_at: string | null;
  sms_opt_in: boolean;
  sms_opt_in_at: string | null;
  sms_opt_in_text: string | null;
};

export function ghlPayload(r: LeadRow): GhlLead {
  return {
    first_name: r.first_name ?? "",
    email: r.email,
    phone: r.sms_opt_in ? (r.phone ?? "") : "",
    email_marketing_opt_in: r.email_opt_in,
    email_opt_in_at: r.email_opt_in_at ?? "",
    sms_opt_in: r.sms_opt_in,
    sms_opt_in_at: r.sms_opt_in_at ?? "",
    sms_consent_text: r.sms_opt_in ? (r.sms_opt_in_text ?? "") : "",
    source: "Menopause Momentum app",
  };
}

/**
 * Sends a contact to GoHighLevel's Inbound Webhook, only when GHL_LEAD_WEBHOOK_URL is set. Never throws.
 * Women who didn't tick the email box are never sent at all, so an "email everyone" in GHL can't reach them.
 * The one exception is `optOut`: she turned emails off in Account, and GHL has to be told to stop.
 */
export async function sendToGhl(r: LeadRow, opts: { optOut?: boolean } = {}): Promise<boolean> {
  if (!r.email_opt_in && !opts.optOut) return false;
  const url = process.env.GHL_LEAD_WEBHOOK_URL;
  if (!url || !url.startsWith("https://")) return false;
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ghlPayload(r)), signal: AbortSignal.timeout(5000) });
    if (!res.ok) console.error("sendToGhl", res.status);
    return res.ok;
  } catch (e) {
    console.error("sendToGhl", (e as Error).message);
    return false;
  }
}
