"use server";
import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getViewer } from "@/server/viewer";
import { HEALTH_CONSENT_VERSION } from "@/content/links";
import { EMAIL_OPTIN, EMAIL_RE, SMS_OPTIN, normalizeUsPhone } from "@/content/consents";
import { sendToGhl, type LeadRow } from "@/server/leads";
import { sourceFromCookie } from "@/server/source";

export type LeadResult = { ok: true } | { ok: false; error: string };

/**
 * Saves her contact details and the exact marketing consents she ticked, then passes ONLY those
 * to GoHighLevel. Ticking a box records consent; leaving it unticked never removes an earlier yes
 * (she withdraws by replying STOP or unsubscribing). Quiz answers never come through here.
 */
export async function captureLead(input: {
  firstName: unknown;
  email: unknown;
  emailOptIn?: unknown;
  phone?: unknown;
  smsOptIn?: unknown;
  consent: unknown;
}): Promise<LeadResult> {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase().slice(0, 200) : "";
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  const firstName = typeof input.firstName === "string" ? input.firstName.trim().slice(0, 40) : "";
  const c = input.consent as { at?: string; version?: string } | null;
  if (!c || c.version !== HEALTH_CONSENT_VERSION || !c.at || Number.isNaN(Date.parse(c.at))) {
    return { ok: false, error: "Please agree to the Health Data Notice at the start of the quiz first." };
  }
  const wantsSms = input.smsOptIn === true;
  const rawPhone = typeof input.phone === "string" ? input.phone.trim() : "";
  const phone = rawPhone ? normalizeUsPhone(rawPhone) : null;
  if (rawPhone && !phone) return { ok: false, error: "Please enter a 10-digit US mobile number, or leave it blank." };
  if (wantsSms && !phone) return { ok: false, error: "Add your mobile number to get texts, or untick the box." };
  if (phone && !wantsSms) return { ok: false, error: "Tick the box if you'd like texts, or clear the number." };

  const now = new Date().toISOString();
  const h = await headers();
  const viewer = await getViewer().catch(() => null);
  const proof = { consent_ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null, consent_user_agent: (h.get("user-agent") ?? "").slice(0, 300) || null };

  const admin = supabaseAdmin();
  const { data: prev } = await admin.from("leads").select("*").eq("email", email).maybeSingle();
  const row: Record<string, unknown> = {
    email,
    first_name: firstName || prev?.first_name || null,
    health_consent_version: c.version,
    health_consent_at: c.at,
    updated_at: now,
    ...(viewer ? { user_id: viewer.userId } : {}),
  };
  if (input.emailOptIn === true) Object.assign(row, { email_opt_in: true, email_opt_in_at: now, email_opt_in_version: EMAIL_OPTIN.version, email_opt_in_text: EMAIL_OPTIN.text, ...proof });
  if (wantsSms && phone) Object.assign(row, { phone, sms_opt_in: true, sms_opt_in_at: now, sms_opt_in_version: SMS_OPTIN.version, sms_opt_in_text: SMS_OPTIN.text, ...proof });

  // Where she first found us (first link wins). Kept only here, never sent to GHL.
  const src = await sourceFromCookie();
  if (src && !prev?.source) row.source = src;
  const write = (r: Record<string, unknown>) =>
    prev ? admin.from("leads").update(r).eq("id", prev.id).select("*").single() : admin.from("leads").insert(r).select("*").single();
  let saved = await write(row);
  if (saved.error && "source" in row && /source/.test(saved.error.message)) {
    // The "source" column isn't on the live database yet: save everything else.
    delete row.source;
    saved = await write(row);
  }
  if (saved.error) console.error("captureLead", saved.error.message);
  const lead = (saved.data ?? { ...prev, ...row }) as LeadRow & { id?: string };
  const sent = await sendToGhl({
    email: lead.email,
    first_name: lead.first_name ?? null,
    phone: lead.phone ?? null,
    email_opt_in: !!lead.email_opt_in,
    email_opt_in_at: lead.email_opt_in_at ?? null,
    sms_opt_in: !!lead.sms_opt_in,
    sms_opt_in_at: lead.sms_opt_in_at ?? null,
    sms_opt_in_text: lead.sms_opt_in_text ?? null,
  });
  if (sent && lead.id) await admin.from("leads").update({ ghl_sent_at: new Date().toISOString() }).eq("id", lead.id);
  return { ok: true };
}
