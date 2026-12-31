import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { anonKey, makeMilestoneToolkit, makeUser, type MilestoneToolkit, removeUsers, service, type TestUser, url } from "../helpers";
import { api, SITE } from "./session";

const TOOLKIT = "22222222-2222-4222-8222-000000000001";
const RESOURCE = "33333333-3333-4333-8333-000000000001";
const VIDEO = "11111111-1111-4111-8111-000000000001";
const beat = (extra = {}) => ({ video_id: VIDEO, session_id: null, position: 0, playing: true, playback_rate: 1, ...extra });
const stamp = Date.now().toString(36);

let user: TestUser, admin: TestUser, locked: MilestoneToolkit;
beforeAll(async () => {
  user = await makeUser();
  admin = await makeUser("admin");
  locked = await makeMilestoneToolkit(600);
});
afterAll(async () => {
  await service.from("toolkits").delete().like("slug", `test-${stamp}%`);
  await locked?.remove();
  await removeUsers([user, admin]);
});

describe("access control", () => {
  it("asks signed-out visitors to sign in", async () => {
    for (const [path, method, body] of [
      ["/api/watch/heartbeat", "POST", beat()],
      ["/api/watch/progress", "GET"],
      ["/api/learning/quiz", "POST", { quiz_id: VIDEO, answers: [0] }],
      [`/api/resources/${RESOURCE}/download`, "GET"],
      ["/api/youtube/subscription", "GET"],
      ["/api/admin/videos", "POST", {}],
    ] as [string, string, unknown?][]) {
      expect((await api(null, path, { method, body })).status, path).toBe(401);
    }
  });
  it("keeps normal users out of every admin endpoint", async () => {
    for (const [path, method] of [
      ["videos", "POST"], [`videos/${VIDEO}`, "PATCH"], [`videos/${VIDEO}`, "DELETE"], ["videos/lookup?video=M7lc1UVf-VE", "GET"],
      ["toolkits", "POST"], [`toolkits/${TOOLKIT}`, "PATCH"], [`toolkits/${TOOLKIT}`, "DELETE"], [`toolkits/${TOOLKIT}/quiz`, "PUT"],
      ["resources", "POST"], ["resources/upload-url", "POST"], [`resources/${RESOURCE}`, "PATCH"], [`resources/${RESOURCE}`, "DELETE"], [`users/${user.id}`, "PATCH"],
    ]) {
      expect((await api(user, `/api/admin/${path}`, { method, body: method === "GET" || method === "DELETE" ? undefined : {} })).status, `${method} ${path}`).toBe(403);
    }
  });
  it("redirects people away from private pages", async () => {
    const out = await api(null, "/dashboard");
    expect(out.headers.get("location")).toContain("/sign-in?next=%2Fdashboard");
    for (const page of ["", "/users", "/audit", "/resources"]) expect((await api(user, `/admin${page}`)).headers.get("location"), page).toContain("/dashboard");
  });
  it("rejects writes that come from other sites", async () => {
    for (const origin of ["https://evil.example", null]) {
      expect((await api(user, "/api/watch/heartbeat", { method: "POST", body: beat(), origin })).status).toBe(403);
      expect((await api(admin, `/api/admin/toolkits/${TOOLKIT}`, { method: "DELETE", origin })).status).toBe(403);
    }
  });
});

describe("validation", () => {
  it("rejects malformed input and ignores claimed progress", async () => {
    expect((await api(user, "/api/watch/heartbeat", { method: "POST", body: beat({ position: -5 }) })).status).toBe(400);
    expect((await api(user, "/api/watch/heartbeat", { method: "POST", body: beat({ video_id: "1 or 1=1" }) })).status).toBe(400);
    const claimed = await (await api(user, "/api/watch/heartbeat", { method: "POST", body: beat({ user_id: admin.id, progress_percentage: 100, milestone_completed: true }) })).json();
    expect(claimed).toMatchObject({ valid_watched_seconds: 0, milestone_completed: false });
    const jump = await (await api(user, "/api/watch/heartbeat", { method: "POST", body: beat({ session_id: claimed.session_id, position: 1300 }) })).json();
    expect(jump).toMatchObject({ outcome: "rejected_skip", valid_watched_seconds: 0, unlocked: false });
    const { progress } = await (await api(user, "/api/watch/progress")).json();
    expect(progress).toHaveLength(1);
  });
  it("returns 404 for unknown items without details", async () => {
    expect((await api(null, "/api/toolkits/not-a-toolkit")).status).toBe(404);
    expect((await api(user, `/api/resources/${crypto.randomUUID()}/download`)).status).toBe(404);
  });
});

describe("downloads", () => {
  it("refuses locked files, then hands out a short-lived private link once access exists", async () => {
    const refused = await api(user, `/api/resources/${locked.resource}/download`);
    expect(refused.status).toBe(403);
    expect(JSON.stringify(await refused.json())).not.toContain("uploads/");

    expect((await api(admin, `/api/admin/users/${user.id}`, { method: "PATCH", body: { grant_toolkit_id: locked.toolkit } })).status).toBe(200);
    const { url: link } = await (await api(user, `/api/resources/${locked.resource}/download`)).json();
    expect(link).toContain("token=");
    const file = await fetch(link);
    expect(file.status).toBe(200);
    expect(await file.text()).toBe("a,b\n1,2\n");
    expect((await fetch(link.split("?")[0])).ok).toBe(false);
    const { count } = await service.from("download_logs").select("*", { count: "exact", head: true }).eq("user_id", user.id);
    expect(count).toBe(1);

    await api(admin, `/api/admin/users/${user.id}`, { method: "PATCH", body: { revoke_toolkit_id: locked.toolkit } });
    expect((await api(user, `/api/resources/${locked.resource}/download`)).status).toBe(403);
  });
  it("opens a sample toolkit to anyone who is signed in", async () => {
    const { url: link } = await (await api(user, `/api/resources/${RESOURCE}/download`)).json();
    const file = await fetch(link);
    expect(file.status).toBe(200);
    expect(new Uint8Array(await file.arrayBuffer()).slice(0, 2)).toEqual(new Uint8Array([0x50, 0x4b]));
  });
});

describe("admin workflow", () => {
  it("creates a toolkit, uploads, replaces and deletes a file, and records it", async () => {
    const created = await api(admin, "/api/admin/toolkits", { method: "POST", body: { title: "Test toolkit", slug: `test-${stamp}`, video_id: null, unlock_rule: "signed_in", is_published: true } });
    expect(created.status).toBe(201);
    const { toolkit } = await created.json();
    expect((await api(admin, "/api/admin/toolkits", { method: "POST", body: { title: "Again", slug: `test-${stamp}`, video_id: null } })).status).toBe(409);
    expect((await api(admin, "/api/admin/resources/upload-url", { method: "POST", body: { file_name: "virus.exe", file_size: 10 } })).status).toBe(400);

    const browser = createClient(url, anonKey, { auth: { persistSession: false } });
    const upload = async (name: string, content: string) => {
      const ticket = await (await api(admin, "/api/admin/resources/upload-url", { method: "POST", body: { file_name: name, file_size: content.length } })).json();
      const { error } = await browser.storage.from("toolkit-resources").uploadToSignedUrl(ticket.path, ticket.token, new Blob([content]));
      expect(error).toBeNull();
      return ticket.path as string;
    };
    const details = { toolkit_id: toolkit.id, title: "Test file", description: "", preview_points: ["One"], category: "Tax Planning" };
    const fake = await api(admin, "/api/admin/resources", { method: "POST", body: { ...details, upload_path: await upload("fake.pdf", "this is not a pdf") } });
    expect(fake.status).toBe(400);
    expect((await api(admin, "/api/admin/resources", { method: "POST", body: { ...details, upload_path: "seed/monthly-budget-planner.xlsx" } })).status).toBe(400);

    const first = await upload("real.csv", "a,b\n1,2\n");
    const added = await api(admin, "/api/admin/resources", { method: "POST", body: { ...details, upload_path: first } });
    expect(added.status).toBe(201);
    const id = (await added.json()).resource.id;
    // sign-in-only toolkit: any signed-in user may download
    expect((await api(user, `/api/resources/${id}/download`)).status).toBe(200);

    const second = await upload("newer.csv", "a,b\n3,4\n5,6\n");
    expect((await api(admin, `/api/admin/resources/${id}`, { method: "PATCH", body: { ...details, title: "Renamed", upload_path: second } })).status).toBe(200);
    const { data: row } = await service.from("resources").select("title, file_path, file_size").eq("id", id).single();
    expect(row).toEqual({ title: "Renamed", file_path: second, file_size: 12 });
    expect((await service.storage.from("toolkit-resources").download(first)).error).toBeTruthy();

    expect((await api(admin, `/api/admin/toolkits/${toolkit.id}/quiz`, { method: "PUT", body: { is_active: true, passing_score: 50, questions: [] } })).status).toBe(400);
    expect((await api(admin, `/api/admin/toolkits/${toolkit.id}`, { method: "DELETE" })).status).toBe(200);
    expect((await service.storage.from("toolkit-resources").download(second)).error).toBeTruthy();
    const { data: log } = await service.from("audit_logs").select("action, entity").eq("actor_id", admin.id);
    expect(log).toEqual(expect.arrayContaining([{ action: "insert", entity: "toolkits" }, { action: "update", entity: "resources" }, { action: "delete", entity: "toolkits" }]));
  });
  it("suspends an account at once and stops admins locking themselves out", async () => {
    expect((await api(admin, `/api/admin/users/${admin.id}`, { method: "PATCH", body: { role: "user" } })).status).toBe(400);
    await api(admin, `/api/admin/users/${user.id}`, { method: "PATCH", body: { account_status: "suspended" } });
    expect((await api(user, "/api/watch/progress")).status).toBe(403);
    expect((await api(user, "/dashboard")).headers.get("location")).toContain("/suspended");
    await api(admin, `/api/admin/users/${user.id}`, { method: "PATCH", body: { account_status: "active" } });
    expect((await api(user, "/api/watch/progress")).status).toBe(200);
  });
});

describe("site basics", () => {
  it("serves public pages, SEO files and security headers", async () => {
    const pages = ["/", "/toolkits", "/toolkit/personal-finance-basics", "/calculators", ...["sip", "emi", "compound-interest", "inflation", "savings", "net-worth"].map((s) => `/calculators/${s}`), "/about", "/contact", "/privacy", "/terms", "/cookies", "/disclaimer", "/sign-in", "/robots.txt", "/sitemap.xml", "/opengraph-image"];
    const statuses = await Promise.all(pages.map(async (p) => [p, (await fetch(SITE + p)).status]));
    expect(statuses.filter(([, s]) => s !== 200)).toEqual([]);
    expect((await fetch(`${SITE}/toolkit/nope`)).status).toBe(404);
    const home = await fetch(SITE);
    expect(home.headers.get("content-security-policy")).toContain("nonce-");
    expect(home.headers.get("x-content-type-options")).toBe("nosniff");
    expect(home.headers.get("x-powered-by")).toBeNull();
    const html = await (await fetch(`${SITE}/toolkit/personal-finance-basics`)).text();
    expect(html).toContain('property="og:title"');
    expect(html).toContain('rel="canonical"');
  });
  it("does not follow outside links after sign-in", async () => {
    const r = await fetch(`${SITE}/auth/callback?next=https://evil.example`, { redirect: "manual", headers: { cookie: "lv_next=https://evil.example" } });
    expect(new URL(r.headers.get("location")!).origin).toBe(SITE);
    expect(r.headers.get("location")).not.toContain("evil");
  });
});
