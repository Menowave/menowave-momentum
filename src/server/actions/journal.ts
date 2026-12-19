"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { requireViewer } from "@/server/viewer";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { env } from "@/lib/env";

const TYPES = ["symptom", "mood", "energy", "sleep"] as const;
type EntryType = (typeof TYPES)[number];

function parseEntry(formData: FormData, timezoneOffsetMin: number) {
  const type = String(formData.get("entry_type") ?? "") as EntryType;
  if (!TYPES.includes(type)) return null;
  const value = Number(formData.get("scale_value"));
  if (!Number.isInteger(value) || value < 1 || value > 5) return null;
  const label = type === "symptom" ? String(formData.get("label") ?? "").trim().slice(0, 80) : null;
  if (type === "symptom" && !label) return null;
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000) || null;
  // <input type="datetime-local"> has no zone; the browser sends its offset alongside.
  const local = String(formData.get("occurred_at") ?? "");
  let occurred = new Date();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) {
    const asUtc = new Date(`${local}:00Z`).getTime() + timezoneOffsetMin * 60_000;
    if (Number.isFinite(asUtc)) occurred = new Date(asUtc);
  }
  return { entry_type: type, scale_value: value, label, note, occurred_at: occurred.toISOString() };
}

export async function saveJournalEntry(formData: FormData) {
  const v = await requireViewer();
  if (!hasPlusFeatures(v.tier)) redirect("/upgrade?from=journal");
  const sb = await supabaseServer();
  const offset = Number(formData.get("tz_offset") ?? 0);
  const entry = parseEntry(formData, Number.isFinite(offset) ? offset : 0);
  if (!entry) redirect("/journal?error=1");
  const id = String(formData.get("id") ?? "");
  if (id) {
    await sb.from("journal_entries").update(entry).eq("id", id).eq("user_id", v.userId);
  } else {
    await sb.from("journal_entries").insert({ ...entry, user_id: v.userId, is_synthetic: env.syntheticOnly });
  }
  revalidatePath("/journal");
  redirect("/journal?saved=1");
}

export async function deleteJournalEntry(formData: FormData) {
  const v = await requireViewer();
  const sb = await supabaseServer();
  await sb.from("journal_entries").delete().eq("id", String(formData.get("id") ?? "")).eq("user_id", v.userId);
  revalidatePath("/journal");
  redirect("/journal?deleted=1");
}

/** Beta helper: fills the journal with obviously-sample entries so testers don't type real health data. */
export async function addSampleJournalEntries() {
  const v = await requireViewer();
  if (!hasPlusFeatures(v.tier)) redirect("/upgrade?from=journal");
  const sb = await supabaseServer();
  const now = Date.now();
  const h = 3_600_000;
  const rows = [
    { entry_type: "symptom", label: "Sample: hot flash", scale_value: 3, note: "Sample entry", occurred_at: new Date(now - 2 * h).toISOString() },
    { entry_type: "sleep", label: null, scale_value: 2, note: "Sample entry", occurred_at: new Date(now - 26 * h).toISOString() },
    { entry_type: "mood", label: null, scale_value: 4, note: null, occurred_at: new Date(now - 30 * h).toISOString() },
    { entry_type: "energy", label: null, scale_value: 3, note: null, occurred_at: new Date(now - 50 * h).toISOString() },
  ].map((r) => ({ ...r, user_id: v.userId, is_synthetic: true }));
  await sb.from("journal_entries").insert(rows);
  revalidatePath("/journal");
  redirect("/journal");
}
