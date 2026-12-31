import { describe, expect, it } from "vitest";
import { QUIZ_V2, SAFETY_ITEM_IDS } from "../../src/content/quiz";

// Answers were reworded in her words on Dec 30 2026; saved answers must still match.
const IDS_BEFORE = ["fitness.feeling-weaker","fitness.changes-in-body-shape","fitness.stiffness-or-aches","fitness.more-tired-with-activity","fitness.slower-recovery","fitness.balance-concerns","fitness.pelvic-floor-concerns","nervous.feeling-on-edge","nervous.difficulty-winding-down","nervous.brain-fog","nervous.irritability","nervous.feeling-overwhelmed","nervous.feeling-unlike-yourself","sleep.night-sweats","sleep.waking-during-the-night","sleep.trouble-falling-asleep","sleep.light-or-broken-sleep","sleep.waking-unrefreshed","sleep.needing-the-bathroom-at-night","mindset.starting-strong-then-losing-momentum","mindset.knowing-what-to-do-but-struggling-to-fol","mindset.decision-fatigue","mindset.doubting-myself","mindset.not-enough-time","mindset.all-or-nothing-thinking","nutrition.energy-dips","nutrition.cravings","nutrition.feeling-unsure-what-to-eat","nutrition.changes-in-body-shape","nutrition.food-guilt","nutrition.feeling-uncomfortable-in-my-body","hormones.hot-flashes-or-night-sweats","hormones.fatigue","hormones.brain-fog","hormones.changes-in-periods","hormones.mood-changes","hormones.unexpected-body-changes","hormones.feeling-dismissed-about-health-concerns","relationships.feeling-alone","relationships.carrying-too-much-mental-load","relationships.difficulty-asking-for-help","relationships.unspoken-resentment","relationships.feeling-disconnected","relationships.repeating-difficult-communication-patter","emotional.more-irritable-or-angry","emotional.emotional-exhaustion","emotional.anxiety","emotional.low-or-hopeless-mood","emotional.critical-self-talk","emotional.feeling-unseen-or-misunderstood","finances.avoiding-looking-at-money","finances.worry-about-retirement","finances.unsure-where-to-start","finances.comparing-myself-to-others","finances.feeling-stuck","finances.feeling-overwhelmed-by-decisions"];

describe("quiz answers in her words", () => {
  it("keeps every answer id", () => {
    expect(QUIZ_V2.categories.flatMap((c) => c.items.map((i) => i.id))).toEqual(IDS_BEFORE);
  });
  it("keeps the crisis answer exactly as it was", () => {
    const low = QUIZ_V2.categories.flatMap((c) => c.items).find((i) => SAFETY_ITEM_IDS.has(i.id))!;
    expect(low.label).toBe("Low or hopeless mood");
  });
});
