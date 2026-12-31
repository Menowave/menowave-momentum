"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireViewer } from "@/server/viewer";
import { notifyAccessRequest } from "@/server/notify";
import { setEmailChoice } from "@/server/email-choice";

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/");
}

export async function requestProgramAccess(formData: FormData) {
  const v = await requireViewer();
  const program = String(formData.get("program") ?? "");
  const email = String(formData.get("membership_email") ?? "").trim().toLowerCase().slice(0, 254);
  if (!["club", "mec"].includes(program) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/account/access?error=1");
  const sb = await supabaseServer();
  const { error } = await sb.from("access_requests").insert({ user_id: v.userId, program, membership_email: email });
  // A second pending request for the same program is a no-op (unique index).
  if (error && !error.message.includes("duplicate")) redirect("/account/access?error=1");
  if (!error) await notifyAccessRequest({ program: program as "club" | "mec", membershipEmail: email, accountEmail: v.email });
  revalidatePath("/account");
  redirect("/account/access?sent=1");
}

export async function updateSettings(formData: FormData) {
  const v = await requireViewer();
  const sb = await supabaseServer();
  const consent = formData.get("marketing_consent") === "on";
  const firstName = String(formData.get("first_name") ?? "").trim().slice(0, 60) || null;
  await sb
    .from("profiles")
    .update({
      first_name: firstName,
      marketing_consent: consent,
      marketing_consent_at: consent ? new Date().toISOString() : null,
    })
    .eq("id", v.userId);
  if (v.email) await setEmailChoice({ email: v.email, userId: v.userId, firstName, on: consent });
  revalidatePath("/", "layout");
  redirect("/account?saved=1");
}

/** Permanently deletes the account and every row that belongs to it (FK cascades). */
export async function deleteAccount(formData: FormData) {
  const v = await requireViewer();
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") redirect("/account/delete?error=1");
  const admin = supabaseAdmin();
  const { data: subs } = await admin.from("memberships").select("stripe_subscription_id, status").eq("user_id", v.userId).not("stripe_subscription_id", "is", null);
  const live = (subs ?? []).filter((s) => ["active", "trialing", "past_due"].includes(s.status));
  if (live.length && process.env.STRIPE_SECRET_KEY) {
    const { stripe } = await import("@/server/stripe");
    const { isMissing } = await import("@/server/stripe");
    for (const s of live) {
      try {
        await stripe().subscriptions.cancel(s.stripe_subscription_id!);
      } catch (e) {
        if (!isMissing(e)) throw e; // a sandbox subscription after live keys go in: nothing to cancel
      }
    }
  }
  // Her contact and marketing-consent record goes too (kept apart from her account, keyed by email).
  await admin.from("leads").delete().eq("user_id", v.userId);
  if (v.email) await admin.from("leads").delete().eq("email", v.email.toLowerCase());
  await admin.from("admin_audit").insert({ actor: "self", action: "account_deleted", target_user: null, details: { canceled_subscriptions: live.length } });
  const sb = await supabaseServer();
  await sb.auth.signOut();
  await admin.auth.admin.deleteUser(v.userId);
  redirect("/?deleted=1");
}
