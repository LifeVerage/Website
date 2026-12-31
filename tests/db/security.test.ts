import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createItem, deleteItem, readMetrics, saveQuiz, setAccess, setAccount, updateItem } from "@/lib/admin-data";
import { closeDb } from "@/lib/db";
import { authorizeDownload, consumeRateLimit, getToolkitQuiz, recordHeartbeat, submitQuiz } from "@/lib/learning";
import { db, makeMilestoneToolkit, makeUser, type MilestoneToolkit, removeUsers, type TestUser } from "../helpers";

const TOOLKIT = "22222222-2222-4222-8222-000000000001";
const RESOURCE = "33333333-3333-4333-8333-000000000001";
const VIDEO = "11111111-1111-4111-8111-000000000001";
const QUIZ_TOOLKIT = "22222222-2222-4222-8222-000000000002";
const QUIZ_VIDEO = "11111111-1111-4111-8111-000000000002";

let alice: TestUser, bob: TestUser, admin: TestUser;
beforeAll(async () => {
  [alice, bob, admin] = [await makeUser(), await makeUser(), await makeUser("admin")];
});
afterAll(async () => {
  await db.run("delete from audit_logs where actor_id = ?", [admin.id]);
  await removeUsers([alice, bob, admin]);
  await closeDb();
});

/** Rewinds the server clock of a session, as if `seconds` had passed since its last heartbeat. */
const rewind = (session: string, seconds: number) =>
  db.run("update watch_sessions set started_at = started_at - interval ? microsecond, last_heartbeat_at = last_heartbeat_at - interval ? microsecond where id = ?", [seconds * 1e6, seconds * 1e6, session]);
const beat = (user: TestUser, video: string, session: string | null, position: number, playing = true, rate = 1) =>
  recordHeartbeat(user.id, { video_id: video, session_id: session, position, playing, playback_rate: rate });
/** Plays [from, to) honestly in 60 second steps. */
async function watch(user: TestUser, video: string, from: number, to: number) {
  let last = await beat(user, video, null, from);
  for (let p = from; p < to; ) {
    const next = Math.min(to, p + 60);
    await rewind(last.session_id, next - p);
    last = await beat(user, video, last.session_id, next);
    p = next;
  }
  return last;
}

describe("admin functions", () => {
  it("refuse everyone who is not an active admin, whatever the caller checked before", async () => {
    const former = await makeUser("admin");
    await setAccount(admin.id, former.id, { account_status: "suspended" });
    for (const who of [alice.id, former.id, crypto.randomUUID()]) {
      const attempts = [
        createItem(who, "toolkits", { title: "x", slug: "x", description: "" }),
        updateItem(who, "toolkits", TOOLKIT, { title: "Hacked" }),
        deleteItem(who, "toolkits", TOOLKIT),
        saveQuiz(who, TOOLKIT, { is_active: false, passing_score: 1, questions: [] }),
        setAccount(who, bob.id, { role: "admin" }),
        setAccess(who, who, TOOLKIT, true),
        readMetrics(who),
      ];
      for (const r of await Promise.allSettled(attempts)) expect(r).toMatchObject({ status: "rejected", reason: { status: 403 } });
    }
    expect(await db.one("select title from toolkits where id = ?", [TOOLKIT])).toEqual({ title: "Personal Finance Basics" });
    await removeUsers([former]);
  });
  it("record each change and keep nothing when it fails", async () => {
    const slug = `draft-${Date.now()}`;
    const draft = (await createItem(admin.id, "toolkits", { title: "Draft", slug, description: "" })).id as string;
    await updateItem(admin.id, "toolkits", draft, { title: "Renamed" });
    await expect(createItem(admin.id, "toolkits", { title: "Copy", slug, description: "" })).rejects.toMatchObject({ status: 409, message: expect.stringContaining("slug") });
    await expect(createItem(admin.id, "toolkits", { title: "", slug: `${slug}-b`, description: "" })).rejects.toMatchObject({ status: 400 });
    await expect(updateItem(admin.id, "toolkits", draft, { video_id: crypto.randomUUID() })).rejects.toMatchObject({ status: 400 });
    await expect(updateItem(admin.id, "toolkits", crypto.randomUUID(), { title: "x" })).rejects.toMatchObject({ status: 404 });
    await deleteItem(admin.id, "toolkits", draft);
    const log = await db.rows<{ action: string; details: string }>("select action, details from audit_logs where entity_id = ? order by id", [draft]);
    expect(log.map((l) => l.action)).toEqual(["insert", "update", "delete"]);
    expect(JSON.parse(log[1].details)).toEqual({ title: { from: "Draft", to: "Renamed" } });
  });
  it("say which video is used twice", async () => {
    await expect(createItem(admin.id, "youtube_videos", { youtube_video_id: "M7lc1UVf-VE", title: "x", description: "", duration_seconds: 5 })).rejects.toMatchObject({ message: "This YouTube video has already been added." });
    await expect(createItem(admin.id, "toolkits", { title: "x", slug: `x-${Date.now()}`, description: "", video_id: VIDEO })).rejects.toMatchObject({ message: "Another toolkit is already linked to this video." });
    // YouTube IDs differ by upper and lower case
    const other = await createItem(admin.id, "youtube_videos", { youtube_video_id: "m7LC1uvF-ve", title: "x", description: "", duration_seconds: 5 });
    await deleteItem(admin.id, "youtube_videos", other.id as string);
  });
  it("suspend a user, which cuts access and sessions at once", async () => {
    const carol = await makeUser();
    await setAccount(admin.id, carol.id, { account_status: "suspended" });
    await expect(beat(carol, VIDEO, null, 0)).rejects.toMatchObject({ status: 403 });
    expect(await authorizeDownload(carol.id, RESOURCE)).toEqual({ allowed: false, reason: "suspended" });
    expect(await db.rows("select user_id from sessions where user_id = ?", [carol.id])).toEqual([]);
    await removeUsers([carol]);
  });
  it("stop admins changing their own role", async () => {
    await expect(setAccount(admin.id, admin.id, { role: "user" })).rejects.toMatchObject({ status: 400 });
  });
  it("cannot leave two admins who demote each other with no admin", async () => {
    const [a, b] = [await makeUser("admin"), await makeUser("admin")];
    const results = await Promise.allSettled([setAccount(a.id, b.id, { role: "user" }), setAccount(b.id, a.id, { role: "user" })]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    await removeUsers([a, b]);
  });
});

describe("what learners can reach", () => {
  it("never includes quiz answers", async () => {
    const quiz = await getToolkitQuiz(alice.id, QUIZ_TOOLKIT);
    expect(quiz!.questions).toHaveLength(3);
    expect(JSON.stringify(quiz)).not.toMatch(/correct_index|explanation/);
  });
  it("excludes files of unpublished toolkits, except for admins", async () => {
    const toolkit = await makeMilestoneToolkit(100);
    await updateItem(admin.id, "toolkits", toolkit.toolkit, { is_published: false, unlock_rule: "signed_in" });
    expect(await authorizeDownload(alice.id, toolkit.resource)).toEqual({ allowed: false, reason: "not_found" });
    expect(await authorizeDownload(admin.id, toolkit.resource)).toMatchObject({ allowed: true });
    await toolkit.remove();
  });
  it("treats text as text, not as SQL", async () => {
    const name = `Robert'); drop table profiles; -- \\' "`;
    await db.run("update profiles set full_name = ? where id = ?", [name, bob.id]);
    expect(await db.one("select full_name from profiles where id = ?", [bob.id])).toEqual({ full_name: name });
    expect(await db.rows("select id from profiles where id = ?", [{ id: 1 } as unknown as string])).toEqual([]);
  });
});

describe("watch tracking", () => {
  it("credits honest playback and resumes later", async () => {
    const u = await makeUser();
    expect((await watch(u, VIDEO, 0, 240)).valid_watched_seconds).toBe(240);
    const again = await beat(u, VIDEO, null, 240);
    expect(again.valid_watched_seconds).toBe(240);
    await rewind(again.session_id, 10);
    expect((await beat(u, VIDEO, again.session_id, 250)).valid_watched_seconds).toBe(250);
    await removeUsers([u]);
  });
  it("does not credit skips, replays, pauses, long gaps or closed sessions", async () => {
    const u = await makeUser();
    const s = (await beat(u, VIDEO, null, 0)).session_id;
    await rewind(s, 10);
    expect(await beat(u, VIDEO, s, 700)).toMatchObject({ outcome: "rejected_skip" });
    await rewind(s, 10);
    expect((await beat(u, VIDEO, s, 710)).valid_watched_seconds).toBe(10);
    await rewind(s, 1);
    expect(await beat(u, VIDEO, s, 700)).toMatchObject({ outcome: "no_progress" });
    await rewind(s, 10); // replay of 700-710
    expect((await beat(u, VIDEO, s, 710, false)).valid_watched_seconds).toBe(10);
    await rewind(s, 30); // was paused
    expect(await beat(u, VIDEO, s, 730)).toMatchObject({ outcome: "resumed" });
    await rewind(s, 300);
    expect(await beat(u, VIDEO, s, 1000)).toMatchObject({ outcome: "stale" });
    await beat(u, QUIZ_VIDEO, null, 0); // a second player retires the first
    await rewind(s, 10);
    expect(await beat(u, VIDEO, s, 1010)).toMatchObject({ outcome: "session_closed", valid_watched_seconds: 10 });
    await removeUsers([u]);
  });
  it("rejects a scripted burst and another user's session", async () => {
    const u = await makeUser();
    let r = await beat(u, VIDEO, null, 0);
    const started = Date.now();
    for (let i = 1; i <= 20; i++) r = await beat(u, VIDEO, r.session_id, i * 30, true, 99);
    expect(r.valid_watched_seconds).toBeLessThan(((Date.now() - started) / 1000) * 2 + 1.1);
    expect(await beat(alice, VIDEO, r.session_id, 5)).toMatchObject({ outcome: "session_closed" });
    for (const position of [-5, NaN, Infinity]) await expect((async () => beat(u, VIDEO, null, position))()).rejects.toMatchObject({ status: 400 });
    await removeUsers([u]);
  });
  it("credits the tolerance only once in many rapid small steps", async () => {
    const u = await makeUser();
    let r = await beat(u, VIDEO, null, 0);
    const started = Date.now();
    for (let i = 1; i <= 40; i++) r = await beat(u, VIDEO, r.session_id, i * 0.3);
    expect(r.valid_watched_seconds).toBeLessThan(((Date.now() - started) / 1000) * 2 + 1.1);
    await removeUsers([u]);
  });
  it("handles requests that arrive together one after another", async () => {
    const u = await makeUser();
    await Promise.all(Array.from({ length: 8 }, () => beat(u, VIDEO, null, 0))); // eight tabs opened at once
    expect(await db.one("select count(*) as n from watch_sessions where user_id = ? and session_status = 'active'", [u.id])).toEqual({ n: 1 });
    const { id } = (await db.one<{ id: string }>("select id from watch_sessions where user_id = ? and session_status = 'active'", [u.id]))!;
    await rewind(id, 10);
    const all = await Promise.all(Array.from({ length: 8 }, () => beat(u, VIDEO, id, 10)));
    expect(all.filter((r) => r.outcome === "credited")).toHaveLength(1);
    expect(Math.max(...all.map((r) => r.valid_watched_seconds))).toBe(10);
    await removeUsers([u]);
  });
});

describe("unlocking", () => {
  let half: MilestoneToolkit, quizzed: MilestoneToolkit;
  beforeAll(async () => {
    half = await makeMilestoneToolkit(1344);
    const quiz = (await db.one<{ questions: string; passing_score: number }>("select questions, passing_score from learning_quizzes where toolkit_id = ?", [QUIZ_TOOLKIT]))!;
    quizzed = await makeMilestoneToolkit(888, { passing_score: quiz.passing_score, questions: JSON.parse(quiz.questions) });
  });
  afterAll(async () => {
    await half?.remove();
    await quizzed?.remove();
  });

  it("opens every sample toolkit on sign-in, without watching or a quiz", async () => {
    const u = await makeUser();
    const seeded = await db.rows<{ id: string }>("select id from resources where file_path like 'seed/%'");
    expect(seeded).toHaveLength(9);
    for (const { id } of seeded) expect(await authorizeDownload(u.id, id)).toMatchObject({ allowed: true });
    const grants = await db.rows<{ grant_reason: string }>("select grant_reason from access_grants where user_id = ?", [u.id]);
    expect(grants.map((g) => g.grant_reason)).toEqual(["signed_in", "signed_in", "signed_in"]);
    await removeUsers([u]);
  });
  it("uses sign-in when no rule is given", async () => {
    const row = await createItem(admin.id, "toolkits", { title: "Default", slug: `test-${crypto.randomUUID()}`, description: "" });
    expect(row).toMatchObject({ unlock_rule: "signed_in", is_published: false });
    await deleteItem(admin.id, "toolkits", row.id as string);
  });
  it("unlocks at 50%, not before, and only that toolkit", async () => {
    const u = await makeUser();
    expect(await watch(u, half.video, 0, 671)).toMatchObject({ milestone_completed: false, unlocked: false });
    expect(await authorizeDownload(u.id, half.resource)).toEqual({ allowed: false, reason: "locked" });
    expect(await watch(u, half.video, 671, 673)).toMatchObject({ milestone_completed: true, unlocked: true });
    expect(await authorizeDownload(u.id, half.resource)).toMatchObject({ allowed: true, file_path: half.path });
    expect(await authorizeDownload(u.id, quizzed.resource)).toMatchObject({ allowed: false });

    // an admin revoking access is final: watching again does not bring it back
    await setAccess(admin.id, u.id, half.toolkit, false);
    expect(await watch(u, half.video, 673, 700)).toMatchObject({ milestone_completed: true, unlocked: false });
    expect(await authorizeDownload(u.id, half.resource)).toEqual({ allowed: false, reason: "locked" });
    await setAccess(admin.id, u.id, half.toolkit, true);
    expect(await authorizeDownload(u.id, half.resource)).toMatchObject({ allowed: true });
    await removeUsers([u]);
  });
  it("needs the milestone before the quiz, and a pass before unlocking", async () => {
    const u = await makeUser();
    const submit = (answers: number[]) => submitQuiz(u.id, quizzed.quizId!, answers);
    expect(await submit([0, 1, 2])).toEqual({ status: "milestone_required" });
    expect(await watch(u, quizzed.video, 0, 445)).toMatchObject({ milestone_completed: true, unlocked: false });
    expect(await submit([0, 1])).toEqual({ status: "invalid_answers" });
    expect(await submit([1, 0, 0])).toMatchObject({ score: 0, passed: false, unlocked: false, explanations: null });
    expect(await submit([0, 1, 0])).toMatchObject({ score: 67, passed: true, unlocked: true });
    for (let i = 0; i < 3; i++) await submit([1, 0, 0]);
    expect(await submit([0, 1, 2])).toEqual({ status: "too_many_attempts" });
    await expect(submitQuiz(u.id, crypto.randomUUID(), [0])).rejects.toMatchObject({ status: 404 });
    await removeUsers([u]);
  });
});

it("limits request rates, also for requests that arrive together, and starts again later", async () => {
  const key = `test:${crypto.randomUUID()}`;
  const hits = await Promise.all(Array.from({ length: 5 }, () => consumeRateLimit(key, 2, 60)));
  expect(hits.filter(Boolean)).toHaveLength(2);
  await db.run("update rate_limits set window_start = window_start - interval 61 second where id = ?", [key]);
  expect(await consumeRateLimit(key, 2, 60)).toBe(true);
  await db.run("delete from rate_limits where id = ?", [key]);
});

it("gives admins metrics", async () => {
  const u = await makeUser();
  await watch(u, VIDEO, 0, 700);
  const data = await readMetrics(admin.id);
  expect(data).toMatchObject({ toolkits: 3, videos: 3, resources: 9 });
  expect(data.active_users).toBeGreaterThan(0);
  expect(data.daily).toHaveLength(30);
  expect(data.daily.at(-1)).toMatchObject({ day: new Date().toISOString().slice(0, 10), milestones: data.milestones });
  expect(data.top_videos[0]).toEqual({ label: "Placeholder video: Personal Finance Basics", value: expect.any(Number), completed: expect.any(Number) });
  await removeUsers([u]);
});
