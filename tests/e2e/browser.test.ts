import { statSync } from "node:fs";
import type { Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createItem, saveQuiz } from "@/lib/admin-data";
import { removeStored } from "@/lib/storage";
import { db, makeUser, removeUsers, type TestUser } from "../helpers";
import { launch, open as openIn, SITE } from "./session";

const stamp = Date.now().toString(36);
const slug = `test-video-${stamp}`;
const SHORT_VIDEO = "jNQXAC9IVRw"; // a public 19 second video, so the milestone takes about 10 seconds
let browser: Browser, user: TestUser, admin: TestUser, toolkitId: string, videoId: string;

const open = (who: TestUser | null) => openIn(browser, who);

beforeAll(async () => {
  browser = await launch();
  user = await makeUser();
  admin = await makeUser("admin");
  await db.run("delete from youtube_videos where youtube_video_id = ?", [SHORT_VIDEO]);
  videoId = (await createItem(admin.id, "youtube_videos", { youtube_video_id: SHORT_VIDEO, title: "Test video", description: "", duration_seconds: 19, is_published: true })).id as string;
  toolkitId = (await createItem(admin.id, "toolkits", { title: "Browser test toolkit", slug, description: "", video_id: videoId, unlock_rule: "milestone", is_published: true })).id as string;
  await saveQuiz(admin.id, toolkitId, { is_active: true, passing_score: 100, questions: [{ question: "Two plus two?", options: ["Three", "Four"], correct_index: 1, explanation: "Count it." }] });
});
afterAll(async () => {
  await browser?.close();
  const files = await db.rows<{ file_path: string }>("select file_path from resources where toolkit_id = ?", [toolkitId]);
  await removeStored(files.map((f) => f.file_path));
  await db.run("delete from toolkits where id = ?", [toolkitId]);
  await db.run("delete from youtube_videos where id = ?", [videoId]);
  await db.run("delete from profiles where google_sub = ?", [`browser-${stamp}`]);
  await removeUsers([user, admin]);
});

describe("learning journey", () => {
  it("signs in through Google and downloads a file", async () => {
    const { page, problems, context } = await open(null);
    // stands in for Google's own page: sends the person straight back with a one-time code
    await context.route("https://accounts.google.com/**", (route) => {
      const asked = new URL(route.request().url()).searchParams;
      expect(asked.get("scope")).toBe("openid email profile");
      expect(asked.get("redirect_uri")).toBe(`${SITE}/auth/callback`);
      const claims = { iss: "https://accounts.google.com", aud: asked.get("client_id"), exp: Date.now() / 1000 + 600, nonce: asked.get("nonce"), sub: `browser-${stamp}`, email: `test-browser-${stamp}@example.com`, email_verified: true, name: "Browser Person" };
      const code = Buffer.from(JSON.stringify({ challenge: asked.get("code_challenge"), claims })).toString("base64url");
      return route.fulfill({ status: 200, contentType: "text/html", body: `<meta http-equiv="refresh" content="0;url=${SITE}/auth/callback?${new URLSearchParams({ state: asked.get("state")!, code })}">` });
    });
    await page.goto(`${SITE}/sign-in?next=/toolkit/personal-finance-basics`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await page.waitForURL(`${SITE}/toolkit/personal-finance-basics`);
    await page.getByRole("heading", { name: "Unlocked" }).waitFor();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download/ }).first().click()]);
    expect(download.suggestedFilename()).toBe("Monthly Budget Planner.xlsx");
    expect(statSync(await download.path()).size).toBe(statSync("seed-files/monthly-budget-planner.xlsx").size);
    expect(problems).toEqual([]);
    await context.close();
  });
  it("opens the files on sign-in, with no watching or quiz step", async () => {
    const path = `${SITE}/toolkit/investing-for-beginners`; // its sample quiz must stay hidden
    const visitor = await open(null);
    await visitor.page.goto(path);
    expect(await visitor.page.getByRole("complementary").getByRole("listitem").allInnerTexts()).toEqual([expect.stringContaining("Sign in with Google")]);
    await visitor.context.close();
    const { page, problems, context } = await open(user);
    await page.goto(path);
    await page.getByRole("heading", { name: "Unlocked" }).waitFor();
    expect(await page.getByRole("heading", { name: "Quick quiz" }).count()).toBe(0);
    await page.getByRole("button", { name: /Download/ }).first().waitFor();
    expect(problems).toEqual([]);
    await context.close();
  });
  it("plays a real video, saves progress, reaches the milestone, passes the quiz and unlocks", async () => {
    const { page, problems, context } = await open(user);
    await page.goto(`${SITE}/toolkit/${slug}`, { waitUntil: "networkidle" });
    expect(await page.getByText("Unlock the files").isVisible()).toBe(true);
    await page.getByRole("button", { name: /^Play/ }).click();
    await page.getByText("Halfway reached").waitFor({ timeout: 45000 });
    const data = await db.one("select valid_watched_seconds, milestone_completed from watch_progress where user_id = ? and video_id = ?", [user.id, videoId]);
    expect(data!.milestone_completed).toBe(true);
    expect(Number(data!.valid_watched_seconds)).toBeLessThanOrEqual(19);

    await page.getByLabel("Three").click();
    await page.getByRole("button", { name: "Check my answers" }).click();
    await page.getByText("You scored 0%").waitFor();
    await page.getByLabel("Four").click();
    await page.getByRole("button", { name: "Check my answers" }).click();
    await page.getByRole("heading", { name: "Unlocked" }).waitFor();

    await page.goto(`${SITE}/dashboard`);
    await page.getByRole("heading", { name: "Welcome, Test" }).waitFor();
    await page.goto(`${SITE}/dashboard/learning`);
    await page.getByText("Quiz passed (100%)").waitFor();
    await page.goto(`${SITE}/dashboard/toolkits`);
    await page.getByText("Browser test toolkit").first().waitFor();
    expect(problems).toEqual([]);
    await context.close();
  });
  it("updates profile settings and logs out", async () => {
    const { page, context } = await open(user);
    await page.goto(`${SITE}/dashboard/settings`);
    await page.getByLabel("Name", { exact: true }).fill("Asha Tester");
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByText("Saved", { exact: false }).first().waitFor();
    const data = await db.one("select full_name from profiles where id = ?", [user.id]);
    expect(data!.full_name).toBe("Asha Tester");
    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("link", { name: "Sign In" }).first().waitFor();
    await page.goto(`${SITE}/dashboard`);
    expect(page.url()).toContain("/sign-in");
    await context.close();
  });
});

describe("admin area", () => {
  it("adds a file through the form and shows every admin page without errors", async () => {
    const { page, problems, context } = await open(admin);
    await page.goto(`${SITE}/admin/toolkits/${toolkitId}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Add file" }).click();
    await page.getByLabel("File", { exact: true }).setInputFiles({ name: "notes.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2\n") });
    await page.getByLabel("Title").last().fill("Uploaded notes");
    await page.getByLabel("Category").click();
    await page.getByRole("option", { name: "Tax Planning" }).click();
    await page.getByRole("button", { name: "Upload file" }).click();
    await page.getByText("Uploaded notes").first().waitFor();
    for (const path of ["", "/toolkits", "/toolkits/new", "/videos", "/resources", "/users", `/users/${user.id}`, "/analytics", "/audit"]) {
      const response = await page.goto(`${SITE}/admin${path}`);
      expect(response!.status(), path).toBe(200);
      expect(await page.locator("h1").count(), path).toBe(1);
    }
    expect(problems).toEqual([]);
    await context.close();
  });
});
