import { test, expect, type Page } from "@playwright/test";
import { POOLS, SIMPLE } from "../../src/content/voice";
import { BREATHERS } from "../../src/content/validation";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, mkdirSync } from "node:fs";

const env = Object.fromEntries(readFileSync(".env.local", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const SHOTS = process.env.SHOTS_DIR ?? "screenshots";
mkdirSync(SHOTS, { recursive: true });
const shot = async (page: Page, name: string) => {
  // Nothing may make the page wider than the phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} overflows horizontally`).toBeLessThanOrEqual(390);
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
};

async function latestCode(email: string) {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`).then((r) => r.json());
    const id = r.messages?.[0]?.ID;
    if (id) {
      const m = await fetch(`http://127.0.0.1:54324/api/v1/message/${id}`).then((r) => r.json());
      const code = String(m.Text ?? m.HTML).match(/\b(\d{6,10})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("no code email");
}

const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function keepGoing(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: new RegExp(`^(${BREATHERS.map((b) => escapeRe(b.cta)).join("|")})$`) }).click();
}

test("free member: quiz → results → sign up → Momentum Guide → Action → check-in; then Plus", async ({ page }) => {
  const email = `tester-${Date.now()}@example.test`;

  // She came from our Instagram link (only the label is kept, first link wins).
  await page.goto("/ig");
  await expect(page).toHaveURL(/\/$/);
  // First visit: the name flows into the logo once, then gets out of her way.
  await expect(page.locator("#mm-intro")).toBeVisible();
  await shot(page, "00-intro");
  await expect(page.locator("#mm-intro")).toHaveCount(0, { timeout: 5000 });
  await shot(page, "01-welcome");
  await page.getByRole("link", { name: "Help me feel better now" }).first().click();
  // Never again on later visits. A second link doesn't replace the first.
  await page.goto("/msg");
  await expect(page.locator("#mm-intro")).toHaveCount(0);
  await page.getByRole("link", { name: "Help me feel better now" }).first().click();
  await page.getByLabel("First name").fill("Dana");
  await expect(page.getByRole("button", { name: "Start my quiz" })).toBeDisabled(); // consent is required first
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await expect(page.getByRole("heading", { name: "Dana, where are you in your midlife journey?" })).toBeVisible();
  await shot(page, "01b-stage");
  await expect(page.getByRole("button", { name: /My periods are regular/ })).toBeVisible();
  await page.getByRole("button", { name: /Honestly\? No idea\./ }).click();

  // Q1 fitness: tap two
  await expect(page.getByRole("heading", { name: "How does your body feel when you move these days?" })).toBeVisible();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByLabel("I'm stiff and achy").check();
  await shot(page, "02-quiz");
  await page.getByRole("button", { name: "Next" }).click();
  // Q2 nervous: prefer not to answer
  await page.getByLabel("Prefer not to answer").check();
  await page.getByRole("button", { name: "Next" }).click();
  // Calm validation screen every 2 questions
  await expect(page.getByRole("heading", { name: "Not sure what's happening to your body? You're in the right place." })).toBeVisible();
  await shot(page, "02b-breather");
  await keepGoing(page);
  // Q3 sleep: four of six
  for (const l of ["I wake up hot and sweaty", "I'm up in the middle of the night, wide awake", "I can't fall asleep", "I slept, but I'm still exhausted"]) await page.getByLabel(l).check();
  await page.getByRole("button", { name: "Next" }).click();
  // Skip the rest
  for (let i = 4; i <= 8; i++) {
    await page.getByRole("button", { name: "Skip for now" }).click();
    if (i % 2 === 0) await keepGoing(page);
  }
  await page.getByRole("button", { name: "See my results" }).click();

  // Email is required; the marketing box is optional and never pre-ticked.
  await expect(page.getByRole("heading", { name: "Dana, where should we save your results?" })).toBeVisible();
  const emailBox = page.getByRole("checkbox", { name: /email me tips/ });
  await expect(emailBox).not.toBeChecked();
  await page.getByRole("button", { name: "See my results" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("valid email");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await emailBox.check();
  await shot(page, "02c-email");
  await page.getByRole("button", { name: "See my results" }).click();

  await expect(page.getByRole("heading", { name: "Dana, you're in the right place." })).toBeVisible();
  // Optional texts: a number without the box is refused; with the box it's saved with the exact wording.
  const smsBox = page.getByRole("checkbox", { name: /text me reminders/ });
  await expect(smsBox).not.toBeChecked();
  await page.getByLabel("Mobile number").fill("(503) 555-0142");
  const cards = page.getByRole("radio");
  await expect(cards).toHaveCount(2); // sleep (67) then fitness (29); nothing invented
  await expect(page.getByText("You mentioned night sweats and waking during the night, and more.")).toBeVisible();
  await page.getByRole("button", { name: "Save my results" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Choose the area");
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Tick the box");
  await smsBox.check();
  await shot(page, "03-results");
  await page.getByRole("button", { name: "Save my results" }).click();

  // Sign up with email code: the quiz email is already filled in.
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(email);
  const { data: lead } = await admin.from("leads").select("*").eq("email", email).single();
  expect(lead).toMatchObject({ first_name: "Dana", phone: "+15035550142", email_opt_in: true, sms_opt_in: true, health_consent_version: "health-notice-2026-12-21" });
  expect(lead.sms_opt_in_text).toContain("Reply STOP to cancel");
  expect(JSON.stringify(lead)).not.toMatch(/night sweats|sleep|fitness/i);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await page.getByLabel("Sign-in code").fill("000000");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("didn't work");
  await page.getByLabel("Sign-in code").fill(await latestCode(email));
  await page.getByRole("button", { name: "Continue" }).click();

  // No choices after she picks her target: straight to one next step.
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Dana\./ })).toBeVisible();
  await expect(page.getByText(/Your next step · 1 of 2 today/)).toBeVisible();
  await shot(page, "04-today-start");
  const { data: srcLead } = await admin.from("leads").select("source").eq("email", email).single();
  expect(srcLead?.source).toBe("ig");
  const { data: srcUsers } = await admin.auth.admin.listUsers();
  expect(srcUsers.users.find((u) => u.email === email)?.app_metadata.source).toBe("ig");
  await page.getByRole("link", { name: "Read it now" }).click();
  await expect(page.getByRole("heading", { name: "Perimenopause Sleep Guide", exact: true })).toBeVisible();
  await shot(page, "05-fix");
  // The PDF opens inside the app (no "you're leaving" warning): every page, then one tap back.
  await page.getByRole("link", { name: "Open my guide" }).click();
  await expect(page.getByRole("img", { name: /Perimenopause Sleep Guide, page 3 of 3/ })).toBeVisible({ timeout: 15000 });
  await shot(page, "05b-guide-pdf");
  await page.getByRole("link", { name: "← Back to my guide" }).click();
  await expect(page.getByRole("heading", { name: "Perimenopause Sleep Guide", exact: true })).toBeVisible();
  // "Can't use hormone therapy?" is offered on every guide (live Dec 30 2026).
  await expect(page.getByRole("link", { name: /Can't use hormone therapy/ })).toBeVisible();
  await page.getByRole("link", { name: "I'm done. What's next?" }).click();

  // Free writes her own first Action as a guided step, with an example tied to her target.
  await expect(page.getByRole("heading", { name: "Now let's build some momentum." })).toBeVisible();
  await expect(page.getByText(/One small thing a day to wake up rested/)).toBeVisible();
  // One big tap with her target's example, or write her own (testers, Dec 28).
  await expect(page.getByRole("button", { name: /^Start with this one: / })).toBeVisible();
  await expect(page.getByRole("link", { name: /Get my 3-Action plan/ }).first()).toBeVisible();
  await shot(page, "06a-today-write");
  await page.getByLabel("Or write my own").fill("Lights out by 10:30");
  await page.getByRole("button", { name: "Start my first Action" }).click();
  await expect(page.getByRole("heading", { name: "Lights out by 10:30" })).toBeVisible();
  await expect(page.getByRole("link", { name: "My Momentum Guide", exact: true })).toBeVisible();
  await shot(page, "06-today-action");
  await page.getByRole("button", { name: /I did it/ }).click();
  await expect(page.getByText("First one done! Your future self just did a happy dance. Carefully. Mind the knees. 🎉")).toBeVisible();
  await expect(page.locator("#next-h")).toHaveText(new RegExp([...POOLS.doneForToday, ...SIMPLE.doneForToday].map(escapeRe).join("|")));
  await expect(page.getByRole("link", { name: "My Momentum Guide", exact: true })).toBeVisible();
  await shot(page, "07-today-done");
  await page.reload();
  await expect(page.getByText(/1 day of showing up/)).toBeVisible();

  // Done card's one button goes to My Momentum, which says hello once (Suzi, Dec 23).
  await page.getByRole("link", { name: "Next step: see my progress →" }).click();
  await expect(page).toHaveURL(/\/momentum$/);
  await expect(page.getByRole("heading", { name: "This is where you'll see yourself coming back." })).toBeVisible();
  await shot(page, "07a-momentum-welcome");
  await page.getByRole("button", { name: "Look around first" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "This is where you'll see yourself coming back." })).toBeHidden();
  // She did her Action and already watched her Guide: a clear finish, no circle of "next steps".
  await expect(page.getByText("You're done for today. See you tomorrow! 💜")).toBeVisible();

  // Free sees her 2 expert Actions locked; tapping one explains the upgrade.
  await expect(page.getByRole("link", { name: "Edit Lights out by 10:30" })).toBeVisible();
  await page.getByRole("button", { name: /Action 2 from/ }).click();
  await expect(page.getByRole("heading", { name: "Dr. Funke designed 2 Aligned Actions for your Target." })).toBeVisible();
  await shot(page, "07b-locked-popup");
  await page.getByRole("button", { name: "Maybe later" }).click();
  await expect(page.getByRole("heading", { name: "Dr. Funke designed 2 Aligned Actions for your Target." })).toBeHidden();

  // Old /fix links still land on the renamed Momentum Guide page.
  await page.goto("/fix/sleep");
  await expect(page).toHaveURL(/\/guide\/sleep$/);
  // Free can't open a second Momentum Guide
  await page.goto("/guide/fitness");
  await expect(page.getByText("This Momentum Guide is part of Plus")).toBeVisible();
  // Free journal is locked
  await page.goto("/journal");
  await expect(page.getByText("The journal is part of Plus")).toBeVisible();
  await shot(page, "08-journal-locked");
  await page.goto("/upgrade");
  await expect(page.getByText("$9.99").first()).toBeVisible();
  await shot(page, "09-upgrade");

  // Comp Plus (same path a verified billing event takes)
  const { data: users } = await admin.auth.admin.listUsers();
  const uid = users.users.find((u) => u.email === email)!.id;
  // Her stage answer is saved on her (owner-only) assessment.
  const { data: asmt } = await admin.from("assessments").select("stage").eq("user_id", uid).single();
  expect(asmt?.stage).toBe("not_sure");
  await admin.from("memberships").insert({ user_id: uid, tier: "plus", source: "comp", status: "active" });

  // Plus: the expert's 2 Actions join hers, no setup screen, with a way to make them hers.
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: /Log my sleep within 30 minutes of waking/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "✏️ Make it yours" })).toBeVisible();
  await expect(page.getByRole("link", { name: "My Momentum Guide", exact: true })).toBeVisible();
  await shot(page, "11-today-plus");

  // My Momentum: a row of boxes per Action for this week.
  await page.getByRole("link", { name: "My Momentum", exact: true }).click();
  await expect(page.getByRole("heading", { name: "1 day of showing up" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Lights out by 10:30, .*: done/ })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "My Momentum Guide", exact: true })).toBeVisible();
  await shot(page, "11b-my-momentum");

  // Tap a box to check it off, tap again to undo (Suzi, Dec 26). Plus can check off an expert Action right after unlocking.
  const sleepLog = page.getByRole("button", { name: /^Log my sleep within 30 minutes of waking, / });
  const sleepN = await sleepLog.count(); // today and every earlier day this week; future days are not
  await sleepLog.nth(sleepN - 1).click();
  await expect(page.getByRole("button", { name: /^Log my sleep within 30 minutes of waking, .*: done/ })).toBeVisible();
  await expect(page.getByText(/1 of 7 days this week|1 of \d this week/).first()).toBeVisible();
  // Same record Today's "I did it" uses, so Today and My Momentum always agree.
  const { data: sleepAction } = await admin.from("actions").select("id").eq("user_id", uid).eq("label", "Log my sleep within 30 minutes of waking").single();
  await expect.poll(async () => (await admin.from("action_logs").select("action_id", { count: "exact", head: true }).eq("action_id", sleepAction!.id)).count).toBe(1);
  await page.getByRole("button", { name: /^Log my sleep within 30 minutes of waking, .*: done/ }).click();
  await expect(sleepLog.nth(sleepN - 1)).toHaveAccessibleName(/: open/);
  await expect.poll(async () => (await admin.from("action_logs").select("action_id", { count: "exact", head: true }).eq("action_id", sleepAction!.id)).count).toBe(0);
  // Fill in a missed earlier day this week (even before this Action was added), then undo it; the streak follows.
  const lights = page.getByRole("button", { name: /^Lights out by 10:30, / });
  const n = await lights.count();
  if (n >= 2) {
    await lights.nth(n - 2).click();
    await expect(page.getByRole("heading", { name: "2 days of showing up" })).toBeVisible();
    await shot(page, "11c-my-momentum-filled-in");
    await lights.nth(n - 2).click();
    await expect(page.getByRole("heading", { name: "1 day of showing up" })).toBeVisible();
  }
  expect(n).toBe(sleepN);
  expect(await page.getByRole("img", { name: /^Lights out by 10:30, .*: coming up/ }).count()).toBe(7 - n);
  await page.getByRole("link", { name: "About my Take Back Target" }).click();
  await page.getByRole("link", { name: "My Momentum Guide", exact: true }).click();
  await expect(page).toHaveURL(/\/guide\//);

  await page.goto("/journal");
  // The sample-entries button is gone now that real answers are allowed (Dec 21 2026).
  await expect(page.getByRole("button", { name: "Fill with sample entries" })).toHaveCount(0);
  await page.locator('input[name="label"]').fill("Headache");
  await page.locator("label").filter({ hasText: /^2$/ }).click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await shot(page, "12-journal-plus");

  // Plus can open other matched Momentum Guides now
  await page.goto("/guide/fitness");
  await expect(page.getByRole("heading", { name: "2-4-6-8-10 + F.U.N." })).toBeVisible();

  await page.getByRole("link", { name: /Can.t use hormone therapy\?/ }).click();
  await expect(page.getByRole("heading", { name: "Can't use hormone therapy? You still have options." })).toBeVisible();
  await expect(page.getByText(/oncology team/)).toBeVisible();
  await expect(page.getByText(/Reviewed by/)).toHaveCount(0);
  await page.goto("/experts");
  await expect(page.getByRole("listitem")).toHaveCount(14);
  await shot(page, "13-experts");
  await page.goto("/account");
  await expect(page.getByRole("link", { name: /Upgrade to The Club/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Explore MEC/ })).toBeVisible();
  await shot(page, "14-account");

  // Streak saver (Dec 28): she missed 2 days. Today welcomes her back with one tiny thing; one tap keeps her streak.
  const { data: prof } = await admin.from("profiles").select("timezone").eq("id", uid).single();
  const tz = prof!.timezone as string;
  const localToday = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const dayMinus = (n: number) => new Date(Date.parse(`${localToday}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  await admin.from("action_logs").delete().eq("user_id", uid);
  await admin.from("checkins").delete().eq("user_id", uid);
  await admin.from("checkins").insert([{ user_id: uid, local_date: dayMinus(4), kind: "action" }, { user_id: uid, local_date: dayMinus(3), kind: "action" }]);
  await page.goto("/today");
  await expect(page.getByText("Keep your streak: do this one tiny thing now.")).toBeVisible();
  await expect(page.getByText("Take 10 slow, deep breaths")).toBeVisible();
  await expect(page.getByText("🔥 Your streak starts today")).toBeVisible();
  await page.getByRole("link", { name: "Give me a different one" }).click();
  await expect(page.getByText("Stand up and stretch for 1 minute")).toBeVisible();
  await expect(page.getByRole("link", { name: "Fill in days I missed →" })).toBeVisible();
  await shot(page, "18-streak-saver");
  await page.getByRole("button", { name: "Done! Keep my streak ✓" }).click();
  await expect(page.getByText("Your streak is safe. 🔥 Nice to have you back.")).toBeVisible();
  await expect(page.getByText("🔥 2 days of showing up")).toBeVisible();
  await expect(page.getByText("Keep your streak: do this one tiny thing now.")).toHaveCount(0);
  // Once a week: the offer doesn't come back right away.
  await page.goto("/today");
  await expect(page.getByText("Keep your streak: do this one tiny thing now.")).toHaveCount(0);
  await page.getByRole("link", { name: "My Momentum", exact: true }).click();
  await expect(page.getByRole("heading", { name: "2 days of showing up" })).toBeVisible();
});

test("signed-out visitors can't reach private pages or data", async ({ page, request }) => {
  for (const p of ["/today", "/journal", "/account", "/focus"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/signin/);
  }
  const r = await request.get("/api/export");
  expect(r.status()).toBe(401);
});

async function latestLink(email: string) {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`).then((r) => r.json());
    const id = r.messages?.[0]?.ID;
    if (id) {
      const m = await fetch(`http://127.0.0.1:54324/api/v1/message/${id}`).then((r) => r.json());
      const href = String(m.HTML).match(/href="([^"]+)"/)?.[1];
      if (href) return href.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("no link email");
}

test("email link opened in a different browser (like Gmail's in-app browser) keeps her quiz and choice", async ({ page, browser }) => {
  const email = `link-${Date.now()}@example.test`;
  await page.goto("/podcast");
  await page.goto("/quiz");
  await page.getByLabel("First name").fill("Lee");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: "Skip this one" }).click();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) {
    await page.getByRole("button", { name: "Skip for now" }).click();
    if (i % 2 === 0) await keepGoing(page);
  }
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await expect(page.getByLabel("Sign-in code")).toBeVisible();

  // A brand-new browser context has none of this browser's storage or cookies.
  const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await other.newPage();
  await p2.goto(await latestLink(email));
  await expect(p2.getByText(/Take Back Your Strength · Day 1 of 60/)).toBeVisible();
  await expect(p2.getByText(/Your next step/)).toBeVisible();
  // Where she came from survives the switch of browser.
  const { data: users } = await admin.auth.admin.listUsers();
  expect(users.users.find((u) => u.email === email)?.app_metadata.source).toBe("podcast");

  // My Momentum offers to set up her first Action right there (no "Showed up" row).
  await p2.goto("/momentum");
  await p2.getByRole("button", { name: "Look around first" }).click();
  await expect(p2.getByText("Showed up")).toHaveCount(0);
  await p2.getByLabel("Set up your first Action").fill("Stretch for 5 minutes");
  await p2.getByRole("button", { name: "Start my first Action" }).click();
  await expect(p2).toHaveURL(/\/momentum$/);
  await expect(p2.getByRole("link", { name: "Edit Stretch for 5 minutes" })).toBeVisible();
  await p2.screenshot({ path: `${SHOTS}/15-momentum-setup-done.png`, fullPage: true });

  // The parked copy is gone once claimed.
  const { count } = await admin.from("quiz_handoffs").select("id", { count: "exact", head: true });
  expect(count).toBe(0);
  await other.close();
});

test("private beta, late tester: Plus once, first check-in first, final the next day, then Keep Plus", async ({ page }) => {
  // A wrong code is a plain 404.
  await page.goto("/join/not-the-code");
  // Streaming pages send 200 before notFound() renders, so check the content.
  await expect(page.getByRole("heading", { name: /couldn.t find that page/i })).toBeVisible();
  expect((await page.context().cookies()).some((c) => c.name === "mm_beta")).toBe(false);

  const email = `beta-${Date.now()}@example.test`;
  // The invite link closed Dec 24 (covered by earlier runs); testers now come back to an existing account.
  await page.goto("/quiz");
  await page.getByLabel("First name").fill("Lee");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: "Skip this one" }).click();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) {
    await page.getByRole("button", { name: "Skip for now" }).click();
    if (i % 2 === 0) await keepGoing(page);
  }
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await page.getByLabel("Sign-in code").fill(await latestCode(email));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/Your next step/)).toBeVisible();

  const { data: users } = await admin.auth.admin.listUsers();
  const uid = users.users.find((u) => u.email === email)!.id;
  const { data: fresh } = await admin.auth.admin.getUserById(uid);
  expect(fresh.user!.app_metadata.health_consent).toMatchObject({ version: "health-notice-2026-12-21" });
  const backdate = (days: number) =>
    admin.auth.admin.updateUserById(uid, { app_metadata: { ...fresh.user!.app_metadata, beta_invite: new Date(Date.now() - days * 86_400_000).toISOString() } });

  // A LATE tester (Dec 26): she joined 4+ days ago and never came back, so both check-ins are due.
  // Pinned to a Dec 24 start: testers from Dec 27 on get the newer both-surveys flow (tested below).
  await backdate((Date.now() - Date.parse("2026-12-24T18:00:00Z")) / 86_400_000);
  // Two Today loads at once (two tabs, a double tap) still grant Plus only once.
  const p2 = await page.context().newPage();
  await Promise.all([page.goto("/today"), p2.goto("/today")]);
  await p2.close();
  // Today may refresh itself right after granting Plus; that self-navigation can interrupt ours.
  await page.goto("/today").catch((e) => { if (!/interrupted by another navigation/.test(String(e))) throw e; });
  await page.waitForURL(/\/today/);
  await page.waitForLoadState("networkidle");
  const { data: ms } = await admin.from("memberships").select("tier, source, expires_at, note").eq("user_id", uid);
  expect(ms).toHaveLength(1);
  expect(ms![0]).toMatchObject({ tier: "plus", source: "comp", note: "beta-invite" });
  const expected = Math.max(Date.parse("2027-02-01T08:00:00Z"), Date.now() + 14 * 86_400_000);
  expect(Math.abs(new Date(ms![0].expires_at!).getTime() - expected)).toBeLessThan(5 * 60_000);

  // The first check-in comes first, never the final one.
  await expect(page.getByRole("link", { name: /Day 5 check-in/ })).toHaveCount(0);
  await page.getByRole("link", { name: /Day 3 check-in/ }).click();
  await expect(page.getByRole("heading", { name: "How's it going so far?" })).toBeVisible();
  await page.locator('label:has(input[name="easy"][value="4"])').click();
  await page.getByLabel("Yes").check();
  await page.locator('textarea[name="liked"]').fill("Sample: the calm screens");
  await page.locator('textarea[name="confused"]').fill("Sample: nothing yet");
  await page.locator('textarea[name="keepFree"]').fill("Sample: yes, it's simple");
  await shot(page, "17-beta-day3");
  await page.getByRole("button", { name: "Send my feedback" }).click();
  await expect(page.getByRole("heading", { name: "Thank you. Truly." })).toBeVisible();

  // Same day Plus turned on: no final check-in yet (it asks about Plus).
  await page.goto("/today");
  await expect(page.getByText(/Your next step/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Day 3 check-in/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Day 5 check-in/ })).toHaveCount(0);

  // The next day: the final check-in appears.
  await admin.from("memberships").update({ created_at: new Date(Date.now() - 26 * 3_600_000).toISOString() }).eq("user_id", uid);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Day 5 check-in/ })).toBeVisible();
  const { data: fb } = await admin.from("beta_feedback").select("survey, answers").eq("user_id", uid);
  expect(fb).toHaveLength(1);
  expect(fb![0].answers).toMatchObject({ easy: "4", guide: "Yes", keepFree: "Sample: yes, it's simple" });

  // Last week of free Plus: a "Keep Plus" nudge. After it ends: back to Free with the same nudge.
  await admin.from("memberships").update({ expires_at: new Date(Date.now() + 3 * 86_400_000).toISOString() }).eq("user_id", uid);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Your free Plus runs through/ })).toBeVisible();
  await admin.from("memberships").update({ expires_at: new Date(Date.now() - 60_000).toISOString() }).eq("user_id", uid);
  await page.goto("/today");
  await page.getByRole("link", { name: /Your free Plus has ended/ }).click();
  await expect(page.getByText("Thank you for testing with us. Your free Plus has ended.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start Plus" })).toBeVisible();
});

test("new tester from Dec 27: invite → both surveys on Today → survey 1 turns on Plus → survey 2", async ({ page }) => {
  test.skip(Date.now() >= Date.parse("2027-01-02T08:00:00Z"), "beta invite link has closed");
  const email = `wave2-${Date.now()}@example.test`;
  await page.goto("/join/msg-4990d583");
  await expect(page.getByRole("heading", { name: "You're one of our first testers." })).toBeVisible();
  await expect(page.getByText(/answer Survey 1 about your first impressions and Plus turns on/)).toBeVisible();
  await shot(page, "16-beta-invite");
  await page.getByRole("link", { name: "Help me feel better now" }).first().click();
  await page.getByLabel("First name").fill("Rae");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: "Skip this one" }).click();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) {
    await page.getByRole("button", { name: "Skip for now" }).click();
    if (i % 2 === 0) await keepGoing(page);
  }
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await page.getByLabel("Sign-in code").fill(await latestCode(email));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/Your next step/)).toBeVisible();

  const { data: users } = await admin.auth.admin.listUsers();
  const uid = users.users.find((u) => u.email === email)!.id;
  expect((await admin.auth.admin.getUserById(uid)).data.user!.app_metadata.beta_invite).toBeTruthy();
  const plusRows = async () => (await admin.from("memberships").select("id", { count: "exact", head: true }).eq("user_id", uid)).count;

  // Day 1, Free: both surveys are on Today, each saying what it's for.
  await page.goto("/today");
  const s1 = page.getByRole("link", { name: /Survey 1: your first impressions/ });
  const s2 = page.getByRole("link", { name: /Survey 2: after you've tried Plus/ });
  await expect(s1).toBeVisible();
  await expect(s2).toBeVisible();
  await expect(s1).toContainText("Answering it turns on Plus, free through Jan 31.");
  await shot(page, "17a-beta-both-surveys");
  expect(await plusRows()).toBe(0);

  await s1.click();
  await expect(page.getByRole("heading", { name: "How's it going so far?" })).toBeVisible();
  await page.locator('label:has(input[name="easy"][value="5"])').click();
  await page.getByLabel("Yes").check();
  await page.locator('textarea[name="liked"]').fill("Sample: the boxes");
  await page.locator('textarea[name="confused"]').fill("Sample: nothing");
  await page.locator('textarea[name="keepFree"]').fill("Sample: yes");
  await page.getByRole("button", { name: "Send my feedback" }).click();
  await expect(page.getByRole("heading", { name: "Thank you. Truly." })).toBeVisible();
  await page.getByRole("link", { name: "Back to my next step" }).click();
  await page.waitForLoadState("networkidle");

  // Same day: Plus is on (once), and only survey 2 is left.
  await expect.poll(plusRows).toBe(1);
  await expect(s1).toHaveCount(0);
  await expect(s2).toBeVisible();
  await shot(page, "17b-beta-survey2-left");

  await s2.click();
  await expect(page.getByRole("heading", { name: "A few days in. How is it really going?" })).toBeVisible();
  await page.locator('label:has(input[name="recommend"][value="9"])').click();
  await page.getByRole("radio", { name: "Maybe" }).check();
  await page.getByRole("radio", { name: "The private journal" }).check();
  await page.locator('textarea[name="price"]').fill("Sample: $9.99");
  await page.getByRole("radio", { name: "Somewhat disappointed" }).check();
  await page.locator('textarea[name="worth"]').fill("Sample: more guides");
  await page.locator('textarea[name="best"]').fill("Sample: journal");
  await page.locator('textarea[name="change"]').fill("Sample: nothing");
  await page.getByRole("button", { name: "Send my feedback" }).click();
  await expect(page.getByRole("heading", { name: "Thank you. Truly." })).toBeVisible();
  await page.goto("/today");
  await expect(s1).toHaveCount(0);
  await expect(s2).toHaveCount(0);
  const { data: fb } = await admin.from("beta_feedback").select("survey").eq("user_id", uid);
  expect(fb!.map((f) => f.survey).sort()).toEqual(["day14", "day3"]);
});

test("a 'Get Plus' link (/email/plus) counts as email and lands her on Plus after sign-up; signed in, straight to Plus", async ({ page }) => {
  const email = `plus-${Date.now()}@example.test`;
  await page.goto("/email/plus");
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/quiz");
  await page.getByLabel("First name").fill("Pat");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: "Skip this one" }).click();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) {
    await page.getByRole("button", { name: "Skip for now" }).click();
    if (i % 2 === 0) await keepGoing(page);
  }
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await page.getByLabel("Sign-in code").fill(await latestCode(email));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/upgrade\?from=link/);
  const { data: users } = await admin.auth.admin.listUsers();
  expect(users.users.find((u) => u.email === email)?.app_metadata.source).toBe("email");
  // Only once: Today is Today again afterwards.
  await page.goto("/today");
  await expect(page).toHaveURL(/\/today$/);
  // Signed in, a Plus link goes straight to Plus.
  await page.goto("/ig/plus");
  await expect(page).toHaveURL(/\/upgrade\?from=link/);
});

test("Calm: Adrianne's practice opens inside the app, step by step, and ends on our next step", async ({ page }) => {
  const email = `calm-${Date.now()}@example.test`;
  await page.goto("/quiz");
  await page.getByLabel("First name").fill("Rae");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: /Honestly\? No idea\./ }).click();
  await page.getByRole("button", { name: "Skip for now" }).click(); // Q1
  await page.getByLabel("I'm on edge for no clear reason").check();
  await page.getByLabel("I can't switch off, even when I'm exhausted").check();
  await page.getByRole("button", { name: "Next" }).click(); // Q2
  await keepGoing(page);
  await page.getByRole("button", { name: "Skip for now" }).click(); // Q3 sleep skipped
  await page.getByRole("button", { name: "Skip for now" }).click(); // Q4
  // She never picked night sweats, so the 3 a.m. screen doesn't say she's soaked in sweat.
  await expect(page.getByRole("heading", { name: "Awake at 3 a.m. again, and running on empty by lunch?" })).toBeVisible();
  await expect(page.getByText("Hormones can play a big part in this")).toBeVisible();
  await keepGoing(page);
  for (let i = 5; i <= 7; i++) {
    await page.getByRole("button", { name: "Skip for now" }).click();
    if (i % 2 === 0) await keepGoing(page);
  }
  // Q8: crisis help shows the moment she picks "Low or hopeless mood", before results.
  await expect(page.getByRole("link", { name: "Call 988" })).toHaveCount(0);
  await page.getByLabel("Low or hopeless mood").check();
  await expect(page.getByRole("link", { name: "Call 988" })).toBeVisible();
  await page.getByLabel("Low or hopeless mood").uncheck();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await keepGoing(page);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("button", { name: "Send my code" }).click();
  await page.getByLabel("Sign-in code").fill(await latestCode(email));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Rae\./ })).toBeVisible();

  // Plus before she's written her own Action: the list shows where "+ 1 of your own" comes from.
  const { data: us } = await admin.auth.admin.listUsers();
  await admin.from("memberships").insert({ user_id: us.users.find((u) => u.email === email)!.id, tier: "plus", source: "comp", status: "active" });
  await page.reload();
  await page.getByText("See all my Actions").click();
  await expect(page.getByText("Your own Action", { exact: true })).toBeVisible();
  await expect(page.getByText("Comes right after your Momentum Guide.")).toBeVisible();

  await page.goto("/guide/nervous");
  await page.getByRole("link", { name: "Start the practice" }).click();
  await expect(page).toHaveURL(/\/guide\/nervous\/practice$/);
  await expect(page.getByRole("heading", { name: "Your body may not need more discipline." })).toBeVisible();
  await page.getByRole("button", { name: "Begin my reset" }).click();
  await expect(page.getByRole("heading", { name: "Come into the present" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Allow a slower breath" })).toBeVisible();
  await page.getByRole("button", { name: "Breathe with me" }).click();
  await expect(page.getByText("Breath 1 of 5")).toBeVisible();
  await shot(page, "19-calm-practice");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "I've done all 4" }).click();
  await expect(page.getByText("Reserve")).toHaveCount(0); // no booking offer inside her step
  await page.getByRole("link", { name: "I'm done. What's next?" }).click();
  await expect(page).toHaveURL(/\/today/);
});
