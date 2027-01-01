import { test, expect, devices, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env.local", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const meta = async (email: string) => (await admin.auth.admin.listUsers()).data.users.find((u) => u.email === email)?.app_metadata;
import { BREATHERS } from "../../src/content/validation";
test.use({ ...devices["iPhone 13"], browserName: "chromium" });
// These start from the invite link, which closes at the end of Jan 1 2027 Pacific (src/server/beta.ts joinUntil).
test.skip(Date.now() >= Date.parse("2027-01-02T08:00:00Z"), "beta invite link has closed");
const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
async function keepGoing(page: Page) { await page.getByRole("button", { name: new RegExp(`^(${BREATHERS.map((b) => escapeRe(b.cta)).join("|")})$`) }).click(); }
async function mail(email: string) {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`).then((r) => r.json());
    const id = r.messages?.[0]?.ID;
    if (id) { const m = await fetch(`http://127.0.0.1:54324/api/v1/message/${id}`).then((r) => r.json()); const t = String(m.Text ?? m.HTML); return { code: t.match(/\b(\d{6})\b/)![1], link: t.match(/https?:\/\/[^\s)"]+verify[^\s)"]+/)![0].replace(/&amp;/g, "&") }; }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("no mail");
}
const say = async (page: Page, label: string) => console.log(`--- ${label}: ${page.url()}\n${(await page.locator("main").innerText().catch(() => "(no main)")).slice(0, 220).replace(/\n+/g, " | ")}`);

test("back button and reused email link always land her home, invite kept", async ({ page, browser }) => {
  const email = `repro-${Date.now()}@example.test`;
  await page.goto("/join/msg-4990d583");
  await page.getByRole("link", { name: "Help me feel better now" }).first().click();
  await page.getByLabel("First name").fill("Sue");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: "Skip this one" }).click();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) { await page.getByRole("button", { name: "Skip for now" }).click(); if (i % 2 === 0) await keepGoing(page); }
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("button", { name: "Send my code" }).click();
  const { code, link } = await mail(email);
  await page.getByLabel("Sign-in code").fill(code);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(/today/); await page.waitForLoadState("networkidle");
  await say(page, "after code");
  // open the guide from Today
  const guide = page.getByRole("link", { name: / it now$/ }).first();
  if (await guide.count()) { await guide.click(); await page.waitForLoadState("networkidle"); await say(page, "guide"); }
  for (let i = 1; i <= 2; i++) { await page.goBack().catch(() => {}); await page.waitForLoadState("networkidle").catch(() => {}); await say(page, `back ${i}`); await expect(page.getByText(/Day 1 of 60/)).toBeVisible(); }
  // Now tap the email link in ANOTHER browser (like Gmail opening Chrome) after the code was used
  const other = await browser.newContext({ ...devices["iPhone 13"] });
  const p2 = await other.newPage();
  await p2.goto(link); await p2.waitForLoadState("networkidle"); await say(p2, "email link, other browser, code already used");
  console.log("cookies other:", (await other.cookies()).map((c) => c.name).join(","));
  // same browser
  await page.goto(link); await page.waitForLoadState("networkidle"); await page.waitForTimeout(1500); await say(page, "email link, same browser"); await expect(page).toHaveURL(/\/today/);
  await page.goto("/join/msg-4990d583"); await say(page, "join again signed in");
  await page.getByRole("link", { name: "Go to My Momentum" }).click(); await page.waitForURL(/momentum/); await say(page, "after join button");
  expect((await meta(email))?.beta_invite).toBeTruthy();
  // Signed out on a new phone browser (Messenger forgot her): the invite offers "Already started? Sign in" and brings her back without redoing the quiz.
  const fresh = await browser.newContext({ ...devices["iPhone 13"] });
  const p3 = await fresh.newPage();
  await fetch(`http://127.0.0.1:54324/api/v1/messages`, { method: "DELETE" }).catch(() => {});
  await p3.goto("/join/msg-4990d583");
  await p3.getByRole("link", { name: "Sign in with your email" }).click();
  await p3.getByRole("textbox", { name: "Email" }).fill(email);
  await p3.getByRole("button", { name: "Send my code" }).click();
  await p3.getByLabel("Sign-in code").fill((await mail(email)).code);
  await p3.getByRole("button", { name: "Continue" }).click();
  await p3.waitForURL(/localhost:3000\/join\//); await say(p3, "signed back in from invite");
  await expect(p3.getByText("Welcome back! You're all set.")).toBeVisible();
  await p3.getByRole("link", { name: "Go to My Momentum" }).click(); await p3.waitForURL(/momentum/);
  await expect(p3.getByText(/Day 1 of 60/).first()).toBeVisible();
  await fresh.close();
});

test("link opened in another browser keeps the beta invite", async ({ page, browser }) => {
  const email = `repro2-${Date.now()}@example.test`;
  await page.goto("/join/msg-4990d583");
  await page.getByRole("link", { name: "Help me feel better now" }).first().click();
  await page.getByLabel("First name").fill("Sue");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("button", { name: "Start my quiz" }).click();
  await page.getByRole("button", { name: "Skip this one" }).click();
  await page.getByLabel("My body feels weaker than it used to").check();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 2; i <= 8; i++) { await page.getByRole("button", { name: "Skip for now" }).click(); if (i % 2 === 0) await keepGoing(page); }
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "See my results" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Save my results" }).click();
  await page.getByRole("button", { name: "Send my code" }).click();
  const { link } = await mail(email);
  console.log("link has b:", /b(=|%3D)msg-4990d583/.test(decodeURIComponent(link)));
  const other = await browser.newContext({ ...devices["iPhone 13"] });
  const p2 = await other.newPage();
  await p2.goto(link); await p2.waitForURL(/today/); await p2.waitForLoadState("networkidle"); await p2.waitForTimeout(1500);
  await say(p2, "other browser via link");
  expect((await meta(email))?.beta_invite).toBeTruthy();
  // and the used link again in a 3rd fresh browser
  const p3 = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  await p3.goto(link); await p3.waitForLoadState("networkidle"); await say(p3, "used link, fresh browser");
  await p3.getByRole("link", { name: "Send me a new code" }).click(); await p3.waitForURL(/signin/); console.log("retry url:", p3.url());
  expect(p3.url()).toContain("/signin?next=%2Fonboarding");
});

test("legal links open inside the app with a way back that keeps her place", async ({ page }) => {
  await page.goto("/quiz");
  await page.getByLabel("First name").fill("Jen");
  await page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ }).check();
  await page.getByRole("link", { name: "Privacy Policy" }).first().click();
  await expect(page).toHaveURL(/\/legal\/privacy/);
  await expect(page.locator("iframe[title='Privacy Policy']")).toHaveAttribute("src", /drive\.google\.com\/file\/d\/.+\/preview/);
  await page.screenshot({ path: `${process.env.SHOTS_DIR ?? "/tmp"}/20-legal.png` });
  await page.getByRole("button", { name: /Back to the app/ }).click();
  await expect(page).toHaveURL(/\/quiz/);
  await expect(page.getByLabel("First name")).toHaveValue("Jen");
  await expect(page.getByRole("checkbox", { name: /Consumer Health Data Privacy Notice/ })).toBeChecked();
  // Arriving straight from outside (no app history): Back goes home.
  await page.goto("/legal/terms");
  await page.getByRole("button", { name: /Back to the app/ }).click();
  await expect(page).toHaveURL(/localhost:3000\/$/);
});
