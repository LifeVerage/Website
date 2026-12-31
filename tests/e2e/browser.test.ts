import type { Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeUser, removeUsers, service, type TestUser } from "../helpers";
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
  await service.from("youtube_videos").delete().eq("youtube_video_id", SHORT_VIDEO);
  const video = await service.from("youtube_videos").insert({ youtube_video_id: SHORT_VIDEO, title: "Test video", duration_seconds: 19, is_published: true }).select("id").single();
  if (video.error) throw video.error;
  videoId = video.data.id;
  const toolkit = await service.from("toolkits").insert({ title: "Browser test toolkit", slug, video_id: videoId, unlock_rule: "milestone", is_published: true }).select("id").single();
  if (toolkit.error) throw toolkit.error;
  toolkitId = toolkit.data.id;
  await service.from("learning_quizzes").insert({ toolkit_id: toolkitId, is_active: true, passing_score: 100, questions: [{ question: "Two plus two?", options: ["Three", "Four"], correct_index: 1, explanation: "Count it." }] });
});
afterAll(async () => {
  await browser?.close();
  await service.from("toolkits").delete().like("slug", `test-%${stamp}%`);
  await service.from("youtube_videos").delete().eq("id", videoId);
  await removeUsers([user, admin]);
});

describe("learning journey", () => {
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
    const { data } = await service.from("watch_progress").select("valid_watched_seconds, milestone_completed").eq("user_id", user.id).single();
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
    const { data } = await service.from("profiles").select("full_name").eq("id", user.id).single();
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
