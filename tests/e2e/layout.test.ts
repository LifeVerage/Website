import type { Browser, BrowserContext, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeUser, removeUsers, type TestUser } from "../helpers";
import { launch, open, SITE } from "./session";

const TOOLKIT = "22222222-2222-4222-8222-000000000002";
let browser: Browser, admin: TestUser;
beforeAll(async () => {
  browser = await launch();
  admin = await makeUser("admin");
});
afterAll(async () => {
  await browser?.close();
  await removeUsers([admin]);
});

describe("responsive layout", () => {
  const check = async (context: BrowserContext, page: Page, problems: string[], paths: string[]) => {
    for (const path of paths) {
      await page.goto(SITE + path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
    }
    expect(problems).toEqual([]);
    await context.close();
  };
  for (const [name, width] of [["iPhone SE", 320], ["phone", 390], ["tablet", 768], ["laptop", 1024]] as const) {
    it(`fits a ${name} (${width}px)`, async () => {
      const { context, page, problems } = await open(browser, admin, { viewport: { width, height: 800 }, hasTouch: width < 1000 });
      await check(context, page, problems, ["/", "/toolkits", "/toolkit/investing-for-beginners", "/calculators/sip", "/calculators/net-worth", "/privacy", "/dashboard", "/dashboard/settings", "/admin", "/admin/resources", `/admin/toolkits/${TOOLKIT}`, "/admin/analytics"]);
    });
  }
  it("opens the phone menu and a calculator recalculates", async () => {
    const { page, context } = await open(browser, null, { viewport: { width: 390, height: 800 }, hasTouch: true });
    await page.goto(SITE, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /menu/i }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Calculators" }).click();
    await page.waitForURL("**/calculators");
    await page.goto(`${SITE}/calculators/sip`, { waitUntil: "networkidle" });
    const before = await page.locator("main").innerText();
    await page.getByLabel(/monthly investment/i).first().fill("25000");
    await expect.poll(() => page.locator("main").innerText()).not.toBe(before);
    await context.close();
  });
});
