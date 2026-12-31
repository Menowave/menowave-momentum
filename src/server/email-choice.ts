import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { EMAIL_OPTIN } from "@/content/consents";
import { sendToGhl, type LeadRow } from "@/server/leads";

/** Her current yes/no for marketing emails: the quiz box and the Account box are the same choice. */
export async function emailOptedIn(email: string): Promise<boolean> {
  const { data } = await supabaseAdmin().from("leads").select("email_opt_in").eq("email", email.toLowerCase()).maybeSingle();
  return !!data?.email_opt_in;
}

/**
 * Account's email box. Saves the change with the wording she saw and passes it to GoHighLevel:
 * a new yes adds her to the list; a no tells GoHighLevel to stop, but only if she was ever sent there.
 * Does nothing when her choice hasn't changed. Never throws, so saving her name always works.
 */
export async function setEmailChoice(input: { email: string; userId: string; firstName: string | null; on: boolean }): Promise<void> {
  try {
    const admin = supabaseAdmin();
    const email = input.email.toLowerCase();
    const { data: prev } = await admin.from("leads").select("*").eq("email", email).maybeSingle();
    if (!!prev?.email_opt_in === input.on) return;
    const now = new Date().toISOString();
    const row: Record<string, unknown> = {
      email,
      user_id: input.userId,
      first_name: input.firstName ?? prev?.first_name ?? null,
      email_opt_in: input.on,
      updated_at: now,
      ...(input.on ? { email_opt_in_at: now, email_opt_in_version: EMAIL_OPTIN.version, email_opt_in_text: EMAIL_OPTIN.text } : {}),
    };
    const { data, error } = await (prev
      ? admin.from("leads").update(row).eq("id", prev.id).select("*").single()
      : admin.from("leads").insert(row).select("*").single());
    if (error || !data) return console.error("setEmailChoice", error?.message);
    if (!input.on && !prev?.ghl_sent_at) return;
    const sent = await sendToGhl(data as LeadRow, { optOut: !input.on });
    if (sent) await admin.from("leads").update({ ghl_sent_at: now }).eq("id", data.id);
  } catch (e) {
    console.error("setEmailChoice", (e as Error).message);
  }
}
