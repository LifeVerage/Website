import { type Browser, chromium } from "playwright-core";
import { createServerClient } from "@supabase/ssr";
import { anonKey, type TestUser, url } from "../helpers";

export const SITE = process.env.TEST_SITE_URL ?? "http://localhost:3000";
if (!["127.0.0.1", "localhost"].includes(new URL(SITE).hostname)) throw new Error("End-to-end tests only run against a local site.");

/** The same cookies a browser holds after signing in. */
export async function sessionCookies(user: TestUser) {
  const jar = new Map<string, string>();
  const client = createServerClient(url, anonKey, {
    cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (list) => list.forEach((c) => jar.set(c.name, c.value)) },
  });
  const { error } = await client.auth.setSession(user.session);
  if (error) throw error;
  return [...jar].map(([name, value]) => ({ name, value }));
}

export async function api(user: TestUser | null, path: string, init: { method?: string; body?: unknown; origin?: string | null; headers?: Record<string, string> } = {}) {
  const cookie = user ? (await sessionCookies(user)).map((c) => `${c.name}=${c.value}`).join("; ") : "";
  return fetch(SITE + path, {
    method: init.method ?? "GET",
    redirect: "manual",
    headers: {
      accept: "application/json",
      cookie,
      ...(init.origin !== null && { origin: init.origin ?? SITE }),
      ...(init.body !== undefined && { "content-type": "application/json" }),
      ...init.headers,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

export const launch = () => chromium.launch({ channel: "chrome" });

export async function open(browser: Browser, who: TestUser | null, options: Parameters<Browser["newContext"]>[0] = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 }, ...options });
  if (who) await context.addCookies((await sessionCookies(who)).map((c) => ({ ...c, url: SITE })));
  const page = await context.newPage();
  const problems: string[] = []; // errors from our own pages; YouTube's own console noise is ignored
  page.on("console", (m) => { if (m.type() === "error" && m.location().url.startsWith(SITE)) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));
  return { context, page, problems };
}
