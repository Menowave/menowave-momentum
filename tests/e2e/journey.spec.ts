import { test, expect, type Page } from "@playwright/test";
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
      const code = String(m.Text ?? m.HTML).match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("no code email");
}

test("free member: quiz → results → sign up → Fix → Action → check-in; then Plus", async ({ page }) => {
  const email = `tester-${Date.now()}@example.test`;

  await page.goto("/");
  await shot(page, "01-welcome");
  await page.getByRole("link", { name: "Find My Focus" }).first().click();
  await page.getByLabel("First name").fill("Dana");
  await page.getByRole("button", { name: "Start my quiz" }).click();

  // Q1 fitness: tap two
  await expect(page.getByRole("heading", { name: "How has your body been moving lately?" })).toBeVisible();
  await page.getByLabel("Feeling weaker").check();
  await page.getByLabel("Stiffness or aches").check();
  await shot(page, "02-quiz");
  await page.getByRole("button", { name: "Next" }).click();
  // Q2 nervous: prefer not to answer
  await page.getByLabel("Prefer not to answer").check();
  await page.getByRole("button", { name: "Next" }).click();
  // Q3 sleep: four of six
  for (const l of ["Night sweats", "Waking during the night", "Trouble falling asleep", "Waking unrefreshed"]) await page.getByLabel(l).check();
  await page.getByRole("button", { name: "Next" }).click();
  // Skip the rest
  for (let i = 4; i <= 8; i++) await page.getByRole("button", { name: "Skip for now" }).click();
  await page.getByRole("button", { name: "See my results" }).click();

  await expect(page.getByRole("heading", { name: "Dana, you're in the right place." })).toBeVisible();
  const cards = page.getByRole("radio");
  await expect(cards).toHaveCount(2); // sleep (67) then fitness (29); nothing invented
  await expect(page.getByText("You mentioned night sweats and waking during the night, and more.")).toBeVisible();
  await page.getByRole("button", { name: "Save my results" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Choose the area");
  await page.getByRole("radio").first().check();
  await shot(page, "03-results");
  await page.getByRole("button", { name: "Save my results" }).click();

  // Sign up with email code
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("didn't work");
  await page.getByLabel("6-digit code").fill(await latestCode(email));
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Your results are saved." })).toBeVisible();
  await page.getByLabel("What should we call you?").fill("Dana");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Take Back Your Rest" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "You're in good hands" })).toBeVisible();
  await shot(page, "04-focus-team");
  await page.getByRole("link", { name: "Read my Expert Fix" }).click();
  await expect(page.getByRole("heading", { name: "Perimenopause Sleep Guide" })).toBeVisible();
  await shot(page, "05-fix");
  await page.getByRole("link", { name: "Make it yours" }).click();

  await page.locator('input[name="personal_label"]').fill("Walk outside for 10 minutes");
  await shot(page, "06-setup-free");
  await page.getByRole("button", { name: "Save my Actions" }).click();
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Dana\./ })).toBeVisible();
  await page.getByRole("button", { name: /Mark done today: Walk outside/ }).click();
  await expect(page.getByText("Your first check-in. You showed up for yourself.")).toBeVisible();
  await shot(page, "07-today-checked-in");
  await page.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(page.getByText("1 day", { exact: true })).toBeVisible();

  // Free can't open a second Fix
  await page.goto("/fix/fitness");
  await expect(page.getByText("This Expert Fix is part of Plus")).toBeVisible();
  // Free journal is locked
  await page.goto("/journal");
  await expect(page.getByText("The journal is part of Plus")).toBeVisible();
  await shot(page, "08-journal-locked");
  await page.goto("/upgrade");
  await shot(page, "09-upgrade");

  // Comp Plus (same path a verified billing event takes)
  const { data: users } = await admin.auth.admin.listUsers();
  const uid = users.users.find((u) => u.email === email)!.id;
  await admin.from("memberships").insert({ user_id: uid, tier: "plus", source: "comp", status: "active" });

  await page.goto("/momentum/setup");
  await expect(page.getByRole("heading", { name: /Suggested by Dr. Funke/ })).toBeVisible();
  await expect(page.locator('input[name="personal_label"]')).toHaveValue("Walk outside for 10 minutes"); // personal Action unchanged
  await shot(page, "10-setup-plus");
  await page.getByRole("button", { name: "Save my Actions" }).click();
  await expect(page.getByRole("button", { name: /Mark done today: Log my sleep/ })).toBeVisible();
  await shot(page, "11-today-plus");

  await page.goto("/journal");
  await page.getByRole("button", { name: "Fill with sample entries" }).click();
  await expect(page.getByText("Sample: hot flash")).toBeVisible();
  await page.locator('input[name="label"]').fill("Sample: headache");
  await page.locator("label").filter({ hasText: /^2$/ }).click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await shot(page, "12-journal-plus");

  // Plus can open other matched Fixes now
  await page.goto("/fix/fitness");
  await expect(page.getByRole("heading", { name: "2-4-6-8-10 + F.U.N." })).toBeVisible();

  await page.goto("/experts");
  await expect(page.getByRole("listitem")).toHaveCount(14);
  await shot(page, "13-experts");
  await page.goto("/account");
  await shot(page, "14-account");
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
  await page.goto("/quiz");
  await page.getByRole("button", { name: "Skip and start" }).click();
  await page.getByLabel("Feeling weaker").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) await page.getByRole("button", { name: "Skip for now" }).click();
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send my code" }).click();
  await expect(page.getByLabel("6-digit code")).toBeVisible();

  // A brand-new browser context has none of this browser's storage or cookies.
  const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await other.newPage();
  await p2.goto(await latestLink(email));
  await expect(p2.getByRole("heading", { name: "Your results are saved." })).toBeVisible();
  await p2.getByLabel("What should we call you?").fill("Robin");
  await p2.getByRole("button", { name: "Continue" }).click();
  await expect(p2.getByRole("heading", { name: "Take Back Your Strength" })).toBeVisible();

  // The parked copy is gone once claimed.
  const { count } = await admin.from("quiz_handoffs").select("id", { count: "exact", head: true });
  expect(count).toBe(0);
  await other.close();
});
