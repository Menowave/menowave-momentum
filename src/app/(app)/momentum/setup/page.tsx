import type { Metadata } from "next";
import Link from "next/link";
import { requireOnboarded } from "@/server/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { FOCUSES } from "@/content/focuses";
import { expertBySlug, shortName } from "@/content/experts";
import { hasPlusFeatures } from "@/lib/domain/entitlements";
import { saveMomentumSetup } from "@/server/actions/momentum";
import { freqOf, type ActionRow } from "@/server/momentum";
import { ActionFields } from "@/components/action-fields";
import { Button, Card, Hint, Lock, PageTitle } from "@/components/ui";
import { ExpertAvatar } from "@/components/brand";

export const metadata: Metadata = { title: "Set up My Momentum" };

export default async function Setup() {
  const v = await requireOnboarded();
  const sb = await supabaseServer();
  const { data } = await sb.from("actions").select("*").eq("user_id", v.userId).neq("status", "archived");
  const rows = (data ?? []) as ActionRow[];
  const personal = rows.find((r) => r.kind === "personal");
  const plus = hasPlusFeatures(v.tier);
  const focus = FOCUSES[v.cycle.focus];
  const lead = expertBySlug(focus.lead)!;

  return (
    <form action={saveMomentumSetup} className="flex flex-col gap-6">
      <PageTitle eyebrow={focus.title} title="Set up My Momentum">
        Make these Actions yours. Choose goals that feel doable for you.
      </PageTitle>

      {plus && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <ExpertAvatar expert={lead} size={44} />
            <div>
              <h2 className="text-[1.42rem]">Suggested by {lead.name}</h2>
              <Hint>Edit anything. Uncheck one to skip it.</Hint>
            </div>
          </div>
          {focus.actions.map((t, i) => {
            const existing = rows.find((r) => r.kind === "expert" && r.template_key === t.key);
            return (
              <Card key={t.key} tone="sea">
                <label className="mb-3 flex items-center gap-3 font-semibold">
                  <input type="checkbox" name={`expert_${i}_include`} defaultChecked={!rows.some((r) => r.kind === "expert") || !!existing} className="h-6 w-6 accent-berry" />
                  Include this Action
                </label>
                <p className="mb-3 text-[0.95rem]">{t.howTo}</p>
                <ActionFields
                  prefix={`expert_${i}_`}
                  label={existing?.label ?? t.label}
                  frequency={existing ? freqOf(existing) : t.frequency}
                  target={existing ? { value: existing.target_value, unit: existing.target_unit } : t.target ? { value: t.target.value, unit: t.target.unit } : undefined}
                  suggestedRange={t.suggestedRange}
                />
                {t.starterDays && <p className="mt-3 text-[0.9rem] text-muted">Try it for {t.starterDays} days first. You can keep it, change it or stop after that.</p>}
              </Card>
            );
          })}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-[1.42rem]">My personal Action</h2>
        <Card tone="blush">
          <ActionFields
            prefix="personal_"
            label={personal?.label ?? ""}
            frequency={personal ? freqOf(personal) : { type: "daily" }}
            target={personal ? { value: personal.target_value, unit: personal.target_unit } : undefined}
            labelHint="Type one small thing you'd love to do for yourself."
            placeholder="e.g. Drink a glass of water before coffee"
          />
        </Card>
      </section>

      {!plus && (
        <Card tone="mist">
          <p className="flex items-center gap-2 font-semibold"><Lock /> Want {shortName(lead)}&apos;s 2 expert Actions too?</p>
          <p className="mt-1 text-muted">Plus adds 2 Actions designed by your lead expert. Your personal Action stays exactly as it is.</p>
          <Link href="/upgrade?from=setup" className="mt-1 inline-block min-h-12 py-3 font-semibold text-berry underline">See Plus</Link>
        </Card>
      )}

      <div className="flex flex-col gap-2">
        <Hint>Check your Actions above, then save.</Hint>
        <Button type="submit">Save my Actions</Button>
      </div>
    </form>
  );
}
