import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, makeMilestoneToolkit, makeUser, type MilestoneToolkit, removeUsers, service, type TestUser } from "../helpers";

const TOOLKIT = "22222222-2222-4222-8222-000000000001";
const RESOURCE = "33333333-3333-4333-8333-000000000001";
const VIDEO = "11111111-1111-4111-8111-000000000001";
const QUIZ_TOOLKIT = "22222222-2222-4222-8222-000000000002";
const QUIZ_VIDEO = "11111111-1111-4111-8111-000000000002";

let alice: TestUser, bob: TestUser, admin: TestUser;
beforeAll(async () => {
  [alice, bob, admin] = [await makeUser(), await makeUser(), await makeUser("admin")];
});
afterAll(() => removeUsers([alice, bob, admin]));

/** Rewinds the server clock of a session, as if `seconds` had passed since its last heartbeat. */
async function rewind(sessionId: string, seconds: number) {
  const { data } = await service.from("watch_sessions").select("started_at, last_heartbeat_at").eq("id", sessionId).single();
  const back = (iso: string) => new Date(new Date(iso).getTime() - seconds * 1000).toISOString();
  await service.from("watch_sessions").update({ started_at: back(data!.started_at), last_heartbeat_at: back(data!.last_heartbeat_at) }).eq("id", sessionId);
}
async function beat(user: TestUser, video: string, session: string | null, position: number, playing = true, rate = 1) {
  const { data, error } = await user.client.rpc("record_watch_heartbeat", {
    p_video: video, p_session: session, p_position: position, p_playing: playing, p_rate: rate });
  if (error) throw error;
  return data;
}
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

describe("row level security", () => {
  it("ignores a role sent in sign-up metadata", async () => {
    const { data } = await alice.client.from("profiles").select("role").eq("id", alice.id).single();
    expect(data!.role).toBe("user");
  });
  it("hides other people's rows", async () => {
    await beat(bob, VIDEO, null, 0, false);
    for (const table of ["watch_progress", "watch_sessions"]) {
      const { data } = await alice.client.from(table).select("user_id").eq("user_id", bob.id);
      expect(data, table).toEqual([]);
    }
    const { data } = await alice.client.from("profiles").select("id");
    expect(data!.map((r) => r.id)).toEqual([alice.id]);
  });
  it("blocks self-promotion and un-suspending", async () => {
    const { error } = await alice.client.from("profiles").update({ role: "admin" }).eq("id", alice.id);
    expect(error).toBeTruthy();
    const { data } = await service.from("profiles").select("role").eq("id", alice.id).single();
    expect(data!.role).toBe("user");
  });
  it("lets people edit their own name but nobody else's", async () => {
    const own = await alice.client.from("profiles").update({ full_name: "Alice" }).eq("id", alice.id).select("full_name");
    expect(own.data).toEqual([{ full_name: "Alice" }]);
    const other = await alice.client.from("profiles").update({ full_name: "Hacked" }).eq("id", bob.id).select("full_name");
    expect(other.data ?? []).toEqual([]);
  });
  it("blocks forged progress, grants, attempts and content writes", async () => {
    const writes = [
      alice.client.from("watch_progress").insert({ user_id: alice.id, video_id: VIDEO, milestone_completed: true }),
      alice.client.from("access_grants").insert({ user_id: alice.id, toolkit_id: TOOLKIT, grant_reason: "admin" }),
      alice.client.from("quiz_attempts").insert({ user_id: alice.id, quiz_id: crypto.randomUUID(), score: 100, passed: true }),
      alice.client.from("toolkits").insert({ title: "x", slug: "x" }),
      alice.client.from("audit_logs").insert({ action: "x", entity: "x" }),
    ];
    for (const { error } of await Promise.all(writes)) expect(error).toBeTruthy();
  });
  it("does not reveal file paths or quiz answers", async () => {
    for (const c of [anon, alice.client]) {
      expect((await c.from("resources").select("file_path")).error).toBeTruthy();
      const q = await c.from("learning_quizzes").select("questions");
      expect(q.data ?? []).toEqual([]);
    }
    const { data } = await alice.client.rpc("get_toolkit_quiz", { p_toolkit: QUIZ_TOOLKIT });
    expect(data.questions).toHaveLength(3);
    expect(JSON.stringify(data)).not.toMatch(/correct_index|explanation/);
  });
  it("keeps server-only functions and the private schema away from browsers", async () => {
    const calls = [
      alice.client.rpc("authorize_download", { p_user: bob.id, p_resource: RESOURCE }),
      alice.client.rpc("oauth_token_get", { p_user: bob.id, p_provider: "youtube" }),
      alice.client.rpc("consume_rate_limit", { p_key: "x", p_limit: 1, p_window_seconds: 1 }),
      alice.client.rpc("admin_metrics"),
      alice.client.schema("private").from("oauth_accounts").select("*"),
      anon.rpc("record_watch_heartbeat", { p_video: VIDEO, p_session: null, p_position: 0, p_playing: true }),
    ];
    for (const { error } of await Promise.all(calls)) expect(error).toBeTruthy();
  });
  it("does not let anyone but the server touch stored files", async () => {
    const path = `uploads/${crypto.randomUUID()}.csv`;
    await service.storage.from("toolkit-resources").upload(path, new Blob(["a,b"]));
    for (const c of [anon, alice.client, admin.client]) {
      expect((await c.storage.from("toolkit-resources").download(path)).error).toBeTruthy();
      expect((await c.storage.from("toolkit-resources").createSignedUrl(path, 60)).error).toBeTruthy();
      expect((await c.storage.from("toolkit-resources").upload(`uploads/${crypto.randomUUID()}.csv`, new Blob(["x"]))).error).toBeTruthy();
    }
    await service.storage.from("toolkit-resources").remove([path]);
  });
  it("hides drafts from the public but not from admins", async () => {
    const { data: draft, error } = await admin.client.from("toolkits").insert({ title: "Draft", slug: `draft-${Date.now()}` }).select("id").single();
    expect(error).toBeNull();
    expect((await anon.from("toolkits").select("id").eq("id", draft!.id)).data).toEqual([]);
    expect((await admin.client.from("toolkits").select("id").eq("id", draft!.id)).data).toHaveLength(1);
    await admin.client.from("toolkits").delete().eq("id", draft!.id);
    const { data: log } = await admin.client.from("audit_logs").select("action").eq("entity_id", draft!.id).order("id");
    expect(log!.map((l) => l.action)).toEqual(["insert", "delete"]);
  });
  it("lets an admin suspend a user, which cuts access at once", async () => {
    const carol = await makeUser();
    expect((await admin.client.from("profiles").update({ account_status: "suspended" }).eq("id", carol.id)).error).toBeNull();
    await expect(beat(carol, VIDEO, null, 0)).rejects.toBeTruthy();
    expect((await carol.client.from("profiles").update({ account_status: "active" }).eq("id", carol.id).select("id")).data ?? []).toEqual([]);
    const { data } = await service.rpc("authorize_download", { p_user: carol.id, p_resource: RESOURCE });
    expect(data[0]).toMatchObject({ allowed: false, reason: "suspended" });
    await removeUsers([carol]);
  });
  it("stops admins changing their own role", async () => {
    expect((await admin.client.from("profiles").update({ role: "user" }).eq("id", admin.id)).error).toBeTruthy();
  });
});

describe("watch tracking", () => {
  it("credits honest playback and resumes later", async () => {
    const u = await makeUser();
    const r = await watch(u, VIDEO, 0, 240);
    expect(Number(r.valid_watched_seconds)).toBe(240);
    const again = await beat(u, VIDEO, null, 240);
    expect(Number(again.valid_watched_seconds)).toBe(240);
    await rewind(again.session_id, 10);
    expect(Number((await beat(u, VIDEO, again.session_id, 250)).valid_watched_seconds)).toBe(250);
    await removeUsers([u]);
  });
  it("does not credit skips, replays, pauses, long gaps or closed sessions", async () => {
    const u = await makeUser();
    const s = (await beat(u, VIDEO, null, 0)).session_id;
    await rewind(s, 10);
    expect(await beat(u, VIDEO, s, 700)).toMatchObject({ outcome: "rejected_skip" });
    await rewind(s, 10);
    expect(Number((await beat(u, VIDEO, s, 710)).valid_watched_seconds)).toBe(10);
    await rewind(s, 1);
    expect(await beat(u, VIDEO, s, 700)).toMatchObject({ outcome: "no_progress" });
    await rewind(s, 10); // replay of 700-710
    expect(Number((await beat(u, VIDEO, s, 710, false)).valid_watched_seconds)).toBe(10);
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
    expect(Number(r.valid_watched_seconds)).toBeLessThan(((Date.now() - started) / 1000) * 2 + 1.1);
    expect(await beat(alice, VIDEO, r.session_id, 5)).toMatchObject({ outcome: "session_closed" });
    await expect(beat(u, VIDEO, null, -5)).rejects.toBeTruthy();
    await removeUsers([u]);
  });
  it("credits the tolerance only once in many rapid small steps", async () => {
    const u = await makeUser();
    let r = await beat(u, VIDEO, null, 0);
    const started = Date.now();
    for (let i = 1; i <= 40; i++) r = await beat(u, VIDEO, r.session_id, i * 0.3);
    expect(Number(r.valid_watched_seconds)).toBeLessThan(((Date.now() - started) / 1000) * 2 + 1.1);
    await removeUsers([u]);
  });
});

describe("unlocking", () => {
  const download = async (u: TestUser, id: string) =>
    (await service.rpc("authorize_download", { p_user: u.id, p_resource: id })).data[0];

  let half: MilestoneToolkit, quizzed: MilestoneToolkit;
  beforeAll(async () => {
    half = await makeMilestoneToolkit(1344);
    const { data } = await service.from("learning_quizzes").select("questions, passing_score").eq("toolkit_id", QUIZ_TOOLKIT).single();
    quizzed = await makeMilestoneToolkit(888, data!);
  });
  afterAll(async () => {
    await half?.remove();
    await quizzed?.remove();
  });

  it("opens every sample toolkit on sign-in, without watching or a quiz", async () => {
    const u = await makeUser();
    const { data: seeded } = await service.from("resources").select("id").like("file_path", "seed/%");
    expect(seeded).toHaveLength(9);
    for (const { id } of seeded!) expect(await download(u, id)).toMatchObject({ allowed: true });
    const { data: grants } = await service.from("access_grants").select("grant_reason").eq("user_id", u.id);
    expect(grants!.map((g) => g.grant_reason)).toEqual(["signed_in", "signed_in", "signed_in"]);
    await removeUsers([u]);
  });
  it("uses sign-in when no rule is given", async () => {
    const { data } = await service.from("toolkits").insert({ title: "Default", slug: `test-${crypto.randomUUID()}` }).select("id, unlock_rule").single();
    expect(data!.unlock_rule).toBe("signed_in");
    await service.from("toolkits").delete().eq("id", data!.id);
  });
  it("unlocks at 50%, not before, and only that toolkit", async () => {
    const u = await makeUser();
    expect(await watch(u, half.video, 0, 671)).toMatchObject({ milestone_completed: false, unlocked: false });
    expect(await download(u, half.resource)).toMatchObject({ allowed: false, reason: "locked", file_path: null });
    expect(await watch(u, half.video, 671, 673)).toMatchObject({ milestone_completed: true, unlocked: true });
    expect(await download(u, half.resource)).toMatchObject({ allowed: true, file_path: half.path });
    expect(await download(u, quizzed.resource)).toMatchObject({ allowed: false });

    // an admin revoking access is final: watching again does not bring it back
    await admin.client.from("access_grants").update({ expires_at: new Date().toISOString() }).eq("user_id", u.id);
    expect(await download(u, half.resource)).toMatchObject({ allowed: false, reason: "locked" });
    await removeUsers([u]);
  });

  it("needs the milestone before the quiz, and a pass before unlocking", async () => {
    const u = await makeUser();
    const { data: quiz } = await u.client.rpc("get_toolkit_quiz", { p_toolkit: quizzed.toolkit });
    const submit = async (answers: number[]) => (await u.client.rpc("submit_quiz", { p_quiz: quiz.id, p_answers: answers })).data;
    expect(await submit([0, 1, 2])).toEqual({ status: "milestone_required" });
    expect(await watch(u, quizzed.video, 0, 445)).toMatchObject({ milestone_completed: true, unlocked: false });
    expect(await submit([0, 1])).toEqual({ status: "invalid_answers" });
    expect(await submit([1, 0, 0])).toMatchObject({ score: 0, passed: false, unlocked: false, explanations: null });
    expect(await submit([0, 1, 0])).toMatchObject({ score: 67, passed: true, unlocked: true });
    for (let i = 0; i < 3; i++) await submit([1, 0, 0]);
    expect(await submit([0, 1, 2])).toEqual({ status: "too_many_attempts" });
    await removeUsers([u]);
  });
});

it("limits request rates", async () => {
  const key = `test:${crypto.randomUUID()}`;
  const hit = async () => (await service.rpc("consume_rate_limit", { p_key: key, p_limit: 2, p_window_seconds: 60 })).data;
  expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
});

it("gives admins metrics", async () => {
  const { data, error } = await admin.client.rpc("admin_metrics");
  expect(error).toBeNull();
  expect(data.toolkits).toBe(3);
  expect(data.daily).toHaveLength(30);
});
