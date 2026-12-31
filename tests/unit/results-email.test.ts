import { describe, expect, it } from "vitest";
import { resultsEmail, RESULTS_EMAIL_SUBJECT } from "@/server/results-email";
import { FOCUSES } from "@/content/focuses";
import { CURRENT_QUIZ } from "@/content/quiz";

describe("results-ready email", () => {
  const m = resultsEmail({ firstName: "Dana <b>", siteUrl: "https://app.menowave.org/" });
  const all = `${m.subject}\n${m.text}\n${m.html.replace(/<[^>]*>/g, " ")}\n${m.url}`.toLowerCase();

  it("uses the approved subject and a plain link back in", () => {
    expect(RESULTS_EMAIL_SUBJECT).toBe("Your next step is ready");
    expect(m.url).toBe("https://app.menowave.org/today");
    expect(m.text).toContain("Hi Dana <b>,");
    expect(m.html).toContain("Hi Dana &lt;b&gt;,");
    expect(m.html).not.toContain("<b>,");
    expect(m.text).toContain("Your results are saved and waiting for you. Tap here to see them and start your first step");
  });

  it("never names a Take Back Target, guide, expert or quiz answer", () => {
    for (const [key, f] of Object.entries(FOCUSES)) {
      expect(all).not.toContain(`/${key}`);
      expect(all).not.toContain(f.fix.title.toLowerCase());
    }
    for (const c of CURRENT_QUIZ.categories) for (const i of c.items) {
      expect(all).not.toContain(i.label.toLowerCase());
      if (i.short) expect(all).not.toContain(i.short.toLowerCase());
    }
    for (const w of ["symptom", "score", "mood", "sleep", "weight", "hormone", "hot flash", "target"]) expect(all).not.toContain(w);
  });
});
