import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readStored, removeStored } from "@/lib/storage";
import { db, makeMilestoneToolkit, makeUser, type MilestoneToolkit, removeUsers, type TestUser } from "../helpers";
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
  await db.run("delete from toolkits where slug like ?", [`test-${stamp}%`]);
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
      ["resources", "POST"], ["resources/upload?file_name=a.csv", "POST"], [`resources/${RESOURCE}`, "PATCH"], [`resources/${RESOURCE}`, "DELETE"], [`users/${user.id}`, "PATCH"],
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
    const file = await api(user, link);
    expect(file.status).toBe(200);
    expect(file.headers.get("content-disposition")).toContain('attachment; filename="Test file.csv"');
    expect(await file.text()).toBe("a,b\n1,2\n");
    // the link is useless without its signature, for another file, later, signed out or for someone else
    expect((await api(user, link.split("?")[0])).status).toBe(403);
    expect((await api(user, link.replace(locked.resource, RESOURCE))).status).toBe(403);
    expect((await api(user, link.replace(/expires=\d+/, "expires=9999999999"))).status).toBe(403);
    expect((await api(null, link)).status).toBe(401);
    expect((await api(admin, link)).status).toBe(403);
    expect(await db.one("select count(*) as n from download_logs where user_id = ?", [user.id])).toEqual({ n: 1 });

    await api(admin, `/api/admin/users/${user.id}`, { method: "PATCH", body: { revoke_toolkit_id: locked.toolkit } });
    expect((await api(user, link)).status).toBe(404); // a link that is still fresh stops working too
    expect((await api(user, `/api/resources/${locked.resource}/download`)).status).toBe(403);
  });
  it("opens a sample toolkit to anyone who is signed in", async () => {
    const { url: link } = await (await api(user, `/api/resources/${RESOURCE}/download`)).json();
    const file = await api(user, link);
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
    expect((await api(admin, "/api/admin/resources/upload?file_name=virus.exe", { method: "POST", raw: "0123456789" })).status).toBe(400);

    const upload = async (name: string, content: string | Uint8Array<ArrayBuffer>) => {
      const sent = await api(admin, `/api/admin/resources/upload?file_name=${name}`, { method: "POST", raw: content });
      expect(sent.status).toBe(200);
      return (await sent.json()).path as string;
    };
    // larger than the 10 MB at which Next.js would cut a request that passes through the proxy
    const big = new Uint8Array(12 * 1024 * 1024).fill(97);
    const bigPath = await upload("big.csv", big);
    expect((await readStored(bigPath))!.length).toBe(big.length);
    expect((await api(admin, "/api/admin/resources/upload?file_name=huge.csv", { method: "POST", raw: new Uint8Array(26 * 1024 * 1024) }).catch(() => ({ ok: false }))).ok).toBe(false);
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
    const row = await db.one("select title, file_path, file_size from resources where id = ?", [id]);
    expect(row).toEqual({ title: "Renamed", file_path: second, file_size: 12 });
    expect(await readStored(first)).toBeNull();

    expect((await api(admin, `/api/admin/toolkits/${toolkit.id}/quiz`, { method: "PUT", body: { is_active: true, passing_score: 50, questions: [] } })).status).toBe(400);
    expect((await api(admin, `/api/admin/toolkits/${toolkit.id}`, { method: "DELETE" })).status).toBe(200);
    expect(await readStored(second)).toBeNull();
    await removeStored([bigPath]);
    const log = await db.rows("select action, entity from audit_logs where actor_id = ?", [admin.id]);
    expect(log).toEqual(expect.arrayContaining([{ action: "insert", entity: "toolkits" }, { action: "update", entity: "resources" }, { action: "delete", entity: "toolkits" }]));
  });
  it("suspends an account at once and stops admins locking themselves out", async () => {
    expect((await api(admin, `/api/admin/users/${admin.id}`, { method: "PATCH", body: { role: "user" } })).status).toBe(400);
    await api(admin, `/api/admin/users/${user.id}`, { method: "PATCH", body: { account_status: "suspended" } });
    expect((await api(user, "/api/watch/progress")).status).toBe(401); // signed out everywhere
    await db.run("insert into sessions (token_hash, user_id, expires_at) values (?, ?, now(3) + interval 1 hour)", [createHash("sha256").update(user.token).digest("hex"), user.id]);
    expect((await api(user, "/api/watch/progress")).status).toBe(403); // signing in again does not help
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
});

describe("Google sign-in", () => {
  const verifier = "v".repeat(64);
  const sub = `test-google-${stamp}`;
  const claims = (extra = {}) => ({ iss: "https://accounts.google.com", aud: "test-client", exp: Math.floor(Date.now() / 1000) + 600, nonce: "n1", sub, email: `test-${stamp}@example.com`, email_verified: true, name: "Asha Rao", role: "admin", ...extra });
  const callback = (answer: object, { state = "s1", next = "/toolkits", challenge = createHash("sha256").update(verifier).digest("base64url") } = {}) => {
    const code = Buffer.from(JSON.stringify({ challenge, claims: answer })).toString("base64url");
    const cookie = `lv_signin=${encodeURIComponent(JSON.stringify({ state: "s1", nonce: "n1", verifier, next }))}`;
    return fetch(`${SITE}/auth/callback?state=${state}&code=${code}`, { redirect: "manual", headers: { cookie } });
  };
  afterAll(() => db.run("delete from profiles where google_sub = ?", [sub]));

  it("creates a normal user, keeps the same account next time and signs out for good", async () => {
    const first = await callback(claims());
    expect(first.headers.get("location")).toBe(`${SITE}/toolkits`);
    const cookie = first.headers.getSetCookie().find((c) => c.startsWith("lv_session="))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    const token = cookie.split(";")[0].split("=")[1];
    const person = { id: "", email: "", token };
    expect((await api(person, "/api/watch/progress")).status).toBe(200);
    expect((await api(person, "/admin")).headers.get("location")).toContain("/dashboard"); // the role claim is ignored
    expect(await db.one("select token_hash from sessions where token_hash = ?", [token])).toBeNull(); // only a hash is stored

    await callback(claims({ email: `test-new-${stamp}@example.com` }));
    expect(await db.rows("select email, full_name, role from profiles where google_sub = ?", [sub])).toEqual([{ email: `test-new-${stamp}@example.com`, full_name: "Asha Rao", role: "user" }]);
    await db.run("update sessions set expires_at = now(3) where user_id = (select id from profiles where google_sub = ?)", [sub]);
    expect((await api(person, "/api/watch/progress")).status).toBe(401);
  });
  it("refuses a wrong state, nonce, audience, verifier, expired or unverified answer", async () => {
    const bad = await Promise.all([
      callback(claims(), { state: "other" }),
      callback(claims({ nonce: "other" })),
      callback(claims({ aud: "another-site" })),
      callback(claims({ iss: "https://evil.example" })),
      callback(claims({ exp: 1000 })),
      callback(claims({ email_verified: false })),
      callback(claims(), { challenge: "wrong" }),
      fetch(`${SITE}/auth/callback?state=s1&code=x`, { redirect: "manual" }), // no cookie from this browser
    ]);
    for (const r of bad) {
      expect(r.headers.get("location")).toContain("/sign-in?error=exchange");
      expect(r.headers.getSetCookie().join()).not.toContain("lv_session");
    }
  });
  it("does not follow outside links after sign-in", async () => {
    const r = await callback(claims(), { next: "https://evil.example" });
    expect(r.headers.get("location")).toBe(`${SITE}/dashboard`);
  });
});
