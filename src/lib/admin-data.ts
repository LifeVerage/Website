// Every admin write goes through here. Each one checks the role in the database and writes the audit log
// in the same transaction as the change, so neither can be skipped.
import { ApiError } from "./api-error";
import { type Db, db, dbProblem, insertRow, type Row, transaction, updateRow, type Value } from "./db";

type Entity = "youtube_videos" | "toolkits" | "resources" | "learning_quizzes" | "access_grants" | "profiles";

async function assertAdmin(tx: Db, actorId: string) {
  // Locked, so that a demotion or suspension cannot slip in half way through.
  if (!(await tx.one("select id from profiles where id = ? and role = 'admin' and account_status = 'active' for update", [actorId]))) {
    throw new ApiError(403, "forbidden", "Only admins can do this.");
  }
}

const HIDDEN = new Set(["updated_at", "created_at", "questions", "file_path", "google_sub", "last_sign_in_at"]);
const readable = (key: string, value: unknown) => (key === "preview_points" && typeof value === "string" ? JSON.parse(value) : value);

async function audit(tx: Db, actorId: string, action: "insert" | "update" | "delete", entity: Entity, before: Row | null, after: Row | null) {
  const details: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys({ ...before, ...after })) {
    if (HIDDEN.has(key) || before?.[key] === after?.[key]) continue;
    details[key] = { from: readable(key, before?.[key]), to: readable(key, after?.[key]) };
  }
  await tx.run("insert into audit_logs (actor_id, action, entity, entity_id, details) values (?, ?, ?, ?, ?)", [actorId, action, entity, String((after ?? before)!.id), JSON.stringify(details)]);
}

const find = (tx: Db, entity: Entity, id: string) => tx.one<Row>(`select * from ${entity} where id = ? for update`, [id]);
const missing = () => new ApiError(404, "not_found", "Not found.");

async function change<T>(actorId: string, work: (tx: Db) => Promise<T>): Promise<T> {
  try {
    return await transaction(async (tx) => {
      await assertAdmin(tx, actorId);
      return work(tx);
    });
  } catch (error) {
    const text = String((error as Error).message);
    switch (dbProblem(error)) {
      case "duplicate":
        if (text.includes("slug")) throw new ApiError(409, "duplicate", "Another toolkit already uses this URL slug.");
        if (text.includes("youtube_video_id")) throw new ApiError(409, "duplicate", "This YouTube video has already been added.");
        if (text.includes("video_id")) throw new ApiError(409, "duplicate", "Another toolkit is already linked to this video.");
        throw new ApiError(409, "duplicate", "This already exists.");
      case "missing_link":
        throw new ApiError(400, "missing_reference", "The linked item no longer exists.");
      case "invalid":
        throw new ApiError(400, "invalid_input", "One of the values is not allowed.");
      default:
        throw error;
    }
  }
}

type Content = "youtube_videos" | "toolkits" | "resources";

export const createItem = (actorId: string, entity: Content, values: Record<string, Value>) =>
  change(actorId, async (tx) => {
    const id = crypto.randomUUID();
    await insertRow(tx, entity, { id, ...values });
    const row = (await find(tx, entity, id))!;
    await audit(tx, actorId, "insert", entity, null, row);
    return row;
  });

/** Returns the row as it was before and as it is now. */
export const updateItem = (actorId: string, entity: Content, id: string, values: Record<string, Value>) =>
  change(actorId, async (tx) => {
    const before = await find(tx, entity, id);
    if (!before) throw missing();
    await updateRow(tx, entity, id, values);
    const after = (await find(tx, entity, id))!;
    await audit(tx, actorId, "update", entity, before, after);
    return { before, after };
  });

/** Returns the stored files that no row uses any more. */
export const deleteItem = (actorId: string, entity: Content, id: string) =>
  change(actorId, async (tx) => {
    const before = await find(tx, entity, id);
    if (!before) throw missing();
    const files =
      entity === "youtube_videos" ? [] : await tx.rows<{ file_path: string }>(`select file_path from resources where ${entity === "toolkits" ? "toolkit_id" : "id"} = ?`, [id]);
    await tx.run(`delete from ${entity} where id = ?`, [id]);
    await audit(tx, actorId, "delete", entity, before, null);
    return files.map((f) => f.file_path);
  });

export const saveQuiz = (actorId: string, toolkitId: string, quiz: { is_active: boolean; passing_score: number; questions: object[] }) =>
  change(actorId, async (tx) => {
    const values = { ...quiz, questions: JSON.stringify(quiz.questions) };
    const before = await tx.one<Row>("select * from learning_quizzes where toolkit_id = ? for update", [toolkitId]);
    const id = (before?.id as string) ?? crypto.randomUUID();
    if (before) await updateRow(tx, "learning_quizzes", id, values);
    else await insertRow(tx, "learning_quizzes", { id, toolkit_id: toolkitId, ...values });
    await audit(tx, actorId, before ? "update" : "insert", "learning_quizzes", before, await find(tx, "learning_quizzes", id));
    return id;
  });

export const setAccount = (actorId: string, userId: string, patch: { role: string } | { account_status: string }) =>
  change(actorId, async (tx) => {
    if (userId === actorId) throw new ApiError(400, "own_account", "You cannot change your own role or status. Ask another admin.");
    const before = await find(tx, "profiles", userId);
    if (!before) throw missing();
    await updateRow(tx, "profiles", userId, patch);
    if ("account_status" in patch && patch.account_status !== "active") await tx.run("delete from sessions where user_id = ?", [userId]);
    await audit(tx, actorId, "update", "profiles", before, await find(tx, "profiles", userId));
  });

export const setAccess = (actorId: string, userId: string, toolkitId: string, allowed: boolean) =>
  change(actorId, async (tx) => {
    const before = await tx.one<Row>("select * from access_grants where user_id = ? and toolkit_id = ? for update", [userId, toolkitId]);
    if (!before && !allowed) throw missing();
    const id = (before?.id as string) ?? crypto.randomUUID();
    if (!before) await insertRow(tx, "access_grants", { id, user_id: userId, toolkit_id: toolkitId, grant_reason: "admin" });
    else if (allowed) await updateRow(tx, "access_grants", id, { grant_reason: "admin", expires_at: null });
    else await tx.run("update access_grants set expires_at = now(3) - interval 1 second where id = ?", [id]);
    await audit(tx, actorId, before ? "update" : "insert", "access_grants", before, await find(tx, "access_grants", id));
  });

// ---------------------------------------------------------------- metrics

type Ranked = { label: string; value: number; completed?: number };
export type Metrics = {
  users: number; active_users: number; toolkits: number; videos: number; resources: number; downloads: number; milestones: number;
  daily: { day: string; downloads: number; views: number; milestones: number }[];
  top_toolkits: Ranked[]; top_resources: Ranked[]; top_videos: Ranked[];
};

export async function readMetrics(actorId: string): Promise<Metrics> {
  if (!(await db.one("select id from profiles where id = ? and role = 'admin' and account_status = 'active'", [actorId]))) throw new ApiError(403, "forbidden", "Only admins can do this.");
  type Count = { day: string; n: number };
  const totals = (await db.one<Record<string, number>>(`select
    (select count(*) from profiles) as users,
    (select count(*) from profiles p where p.last_sign_in_at > now(3) - interval 30 day
       or exists (select 1 from watch_sessions s where s.user_id = p.id and s.last_heartbeat_at > now(3) - interval 30 day)) as active_users,
    (select count(*) from toolkits) as toolkits,
    (select count(*) from youtube_videos) as videos,
    (select count(*) from resources) as resources,
    (select count(*) from download_logs) as downloads,
    (select count(*) from watch_progress where milestone_completed) as milestones,
    utc_date() as today`))!;
  const { today, ...counts } = totals as unknown as Record<string, number> & { today: string };
  const perDay = async (sql: string) => new Map((await db.rows<Count>(sql)).map((r) => [r.day, Number(r.n)]));
  const downloads = await perDay("select date(downloaded_at) as day, count(*) as n from download_logs where downloaded_at >= utc_date() - interval 29 day group by date(downloaded_at)");
  const views = await perDay("select day, sum(views) as n from toolkit_view_counts where day >= utc_date() - interval 29 day group by day");
  const milestones = await perDay("select date(milestone_completed_at) as day, count(*) as n from watch_progress where milestone_completed_at >= utc_date() - interval 29 day group by date(milestone_completed_at)");
  const daily = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(Date.parse(`${today}T00:00:00Z`) - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, downloads: downloads.get(day) ?? 0, views: views.get(day) ?? 0, milestones: milestones.get(day) ?? 0 };
  });
  return {
    ...(counts as Omit<Metrics, "daily" | "top_toolkits" | "top_resources" | "top_videos">),
    daily,
    top_toolkits: await db.rows<Ranked>("select t.title as label, coalesce(sum(c.views), 0) as value from toolkits t left join toolkit_view_counts c on c.toolkit_id = t.id group by t.id, t.title order by value desc, label limit 8"),
    top_resources: await db.rows<Ranked>("select r.title as label, count(l.id) as value from resources r left join download_logs l on l.resource_id = r.id group by r.id, r.title order by value desc, label limit 8"),
    top_videos: await db.rows<Ranked>(`select v.title as label, coalesce(sum(w.valid_watched_seconds > 0), 0) as value, coalesce(sum(w.milestone_completed), 0) as completed
      from youtube_videos v left join watch_progress w on w.video_id = v.id group by v.id, v.title order by value desc, label limit 8`),
  };
}
