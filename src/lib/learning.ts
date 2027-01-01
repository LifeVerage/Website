// The rules for progress, quizzes and access. The user id always comes from the session, never from the request.
import { ApiError } from "./api-error";
import { type Db, db, transaction } from "./db";
import { addRange, type Ranges, totalSeconds } from "./watch-ranges";

const id = () => crypto.randomUUID();
const inPast = (date: string | null) => date !== null && new Date(date) <= new Date();

/** Locks the person's row, so that their requests are handled one after another. */
async function lockActiveUser(tx: Db, userId: string) {
  const user = await tx.one<{ account_status: string }>("select account_status from profiles where id = ? for update", [userId]);
  if (user?.account_status !== "active") throw new ApiError(403, "suspended", "This account is suspended.");
}

/**
 * Grants access when the toolkit's unlock rule is met. An existing grant, even an expired one
 * (revoked by an admin), is never overwritten.
 */
async function evaluateAccess(on: Db, userId: string, toolkitId: string): Promise<boolean> {
  const grant = await on.one<{ expires_at: string | null }>("select expires_at from access_grants where user_id = ? and toolkit_id = ?", [userId, toolkitId]);
  if (grant) return !inPast(grant.expires_at);

  const toolkit = await on.one<{ unlock_rule: string; video_id: string | null }>("select unlock_rule, video_id from toolkits where id = ? and is_published", [toolkitId]);
  if (!toolkit) return false;

  if (toolkit.unlock_rule === "lead_youtube") return false;
  let reason = "signed_in";
  if (toolkit.unlock_rule !== "signed_in") {
    if (!(await hasMilestone(on, userId, toolkit.video_id))) return false;
    reason = "milestone";
    const quiz = await on.one<{ id: string }>("select id from learning_quizzes where toolkit_id = ? and is_active", [toolkitId]);
    if (quiz) {
      if (!(await on.one("select id from quiz_attempts where user_id = ? and quiz_id = ? and passed limit 1", [userId, quiz.id]))) return false;
      reason = "milestone_and_quiz";
    }
  }
  // If an admin decided at the same moment, their decision stays and is what counts.
  await on.run("insert into access_grants (id, user_id, toolkit_id, grant_reason) values (?, ?, ?, ?) on duplicate key update user_id = user_id", [id(), userId, toolkitId, reason]);
  const saved = await on.one<{ expires_at: string | null }>("select expires_at from access_grants where user_id = ? and toolkit_id = ?", [userId, toolkitId]);
  return Boolean(saved && !inPast(saved.expires_at));
}

const hasMilestone = async (on: Db, userId: string, videoId: string | null) =>
  Boolean(videoId && (await on.one("select id from watch_progress where user_id = ? and video_id = ? and milestone_completed", [userId, videoId])));

export async function checkToolkitAccess(userId: string, toolkitId: string) {
  const active = await db.one("select id from profiles where id = ? and account_status = 'active'", [userId]);
  return active ? evaluateAccess(db, userId, toolkitId) : false;
}

export type DownloadDecision =
  | { allowed: true; toolkit_id: string; file_path: string; title: string; file_type: string }
  | { allowed: false; reason: "suspended" | "not_found" | "locked" | "limit_reached" };

export async function authorizeDownload(userId: string, resourceId: string): Promise<DownloadDecision> {
  const user = await db.one<{ role: string; account_status: string; email: string }>("select role, account_status, email from profiles where id = ?", [userId]);
  if (user?.account_status !== "active") return { allowed: false, reason: "suspended" };
  const isAdmin = user.role === "admin";
  const file = await db.one<{ toolkit_id: string; file_path: string; title: string; file_type: string }>(
    "select r.toolkit_id, r.file_path, r.title, r.file_type from resources r join toolkits t on t.id = r.toolkit_id where r.id = ? and (t.is_published or ?)",
    [resourceId, isAdmin],
  );
  if (!file) return { allowed: false, reason: "not_found" };
  if (!isAdmin) {
    const otherDownload = await db.one<{ toolkit_id: string }>(
      "select r.toolkit_id from download_logs d join resources r on r.id = d.resource_id where d.user_id = ? and r.toolkit_id <> ? limit 1",
      [userId, file.toolkit_id],
    );
    if (otherDownload) return { allowed: false, reason: "limit_reached" };
    const leadClaim = await db
      .one<{ claimed_id: string }>(
        "select coalesce(downloaded_toolkit_id, toolkit_id) as claimed_id from toolkit_leads where lower(trim(email)) = lower(trim(?)) and (downloaded_toolkit_id is not null or last_download_at is not null) and coalesce(downloaded_toolkit_id, toolkit_id) <> ? limit 1",
        [user.email, file.toolkit_id],
      )
      .catch(() => null);
    if (leadClaim) return { allowed: false, reason: "limit_reached" };
    if (!(await evaluateAccess(db, userId, file.toolkit_id))) return { allowed: false, reason: "locked" };
  }
  return { allowed: true, toolkit_id: file.toolkit_id, file_path: file.file_path, title: file.title, file_type: file.file_type };
}

export const logDownload = (userId: string, resourceId: string) => db.run("insert into download_logs (id, user_id, resource_id) values (?, ?, ?)", [id(), userId, resourceId]);

// ---------------------------------------------------------------- watch tracking

export type Heartbeat = { video_id: string; session_id: string | null; position: number; playing: boolean; playback_rate: number };
type Session = { id: string; started_at: string; last_heartbeat_at: string; session_status: string; last_position_seconds: number; credited_seconds: number };
type Progress = { id: string; watched_ranges: string; valid_watched_seconds: number; progress_percentage: number; last_position_seconds: number; milestone_completed: boolean; milestone_completed_at: string | null };

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Checks one heartbeat against the server clock and the previous heartbeat.
 * Never trusts elapsed time, duration or percentages from the browser.
 */
export function recordHeartbeat(userId: string, beat: Heartbeat) {
  if (!Number.isFinite(beat.position) || beat.position < 0 || beat.position > 86400) throw new ApiError(400, "invalid_input", "The position is not valid.");
  return transaction(async (tx) => {
    await lockActiveUser(tx, userId);
    const video = await tx.one<{ duration_seconds: number }>("select duration_seconds from youtube_videos where id = ? and is_published", [beat.video_id]);
    if (!video) throw new ApiError(404, "not_found", "This video is not available.");
    await tx.run("insert into watch_progress (id, user_id, video_id, watched_ranges) values (?, ?, ?, '[]') on duplicate key update user_id = user_id", [id(), userId, beat.video_id]);
    const progress = (await tx.one<Progress>("select * from watch_progress where user_id = ? and video_id = ? for update", [userId, beat.video_id]))!;
    const now = new Date((await tx.one<{ now: string }>("select now(3) as now"))!.now);
    const position = round2(Math.min(beat.position, video.duration_seconds));
    const rate = Math.min(Math.max(beat.playback_rate || 1, 0.25), 2);
    const status = beat.playing ? "active" : "paused";
    let sessionId = beat.session_id;
    let outcome = "started";

    if (!sessionId) {
      // Only one playback at a time can earn progress: a new one retires all others.
      await tx.run("update watch_sessions set session_status = 'superseded' where user_id = ? and session_status in ('active', 'paused')", [userId]);
      sessionId = id();
      await tx.run("insert into watch_sessions (id, user_id, video_id, started_at, last_heartbeat_at, last_position_seconds, session_status) values (?, ?, ?, ?, ?, ?, ?)", [sessionId, userId, beat.video_id, now, now, position, status]);
    } else {
      const session = await tx.one<Session>("select * from watch_sessions where id = ? and user_id = ? and video_id = ? for update", [sessionId, userId, beat.video_id]);
      if (!session || session.session_status === "superseded" || session.session_status === "ended") {
        return {
          outcome: "session_closed",
          session_id: sessionId,
          valid_watched_seconds: progress.valid_watched_seconds,
          progress_percentage: progress.progress_percentage,
          milestone_completed: progress.milestone_completed,
          last_position_seconds: progress.last_position_seconds,
          unlocked: false,
        };
      }
      const since = (iso: string) => (now.getTime() - new Date(iso).getTime()) / 1000;
      const elapsed = since(session.last_heartbeat_at);
      const delta = round2(position - session.last_position_seconds);
      let credited = session.credited_seconds;

      if (session.session_status !== "active") outcome = "resumed"; // was paused: nothing to credit, take a new baseline
      else if (elapsed > 75) outcome = "stale"; // too long without contact to vouch for the gap
      else if (delta <= 0) outcome = "no_progress"; // rewound or buffering
      else if (delta > elapsed * rate * 1.1 + 0.35) outcome = "rejected_skip"; // moved further than playback allows
      else if (credited + delta > since(session.started_at) * 2 + 1) outcome = "rejected_rate"; // session as a whole is faster than 2x
      else {
        outcome = "credited";
        const ranges = addRange(JSON.parse(progress.watched_ranges) as Ranges, session.last_position_seconds, position);
        progress.watched_ranges = JSON.stringify(ranges);
        progress.valid_watched_seconds = totalSeconds(ranges);
        credited = round2(credited + delta);
      }
      await tx.run("update watch_sessions set last_heartbeat_at = ?, last_position_seconds = ?, credited_seconds = ?, rejected_heartbeats = rejected_heartbeats + ?, session_status = ? where id = ?", [now, position, credited, outcome.startsWith("rejected") ? 1 : 0, status, session.id]);
    }

    const percentage = Math.min(100, round2((progress.valid_watched_seconds / video.duration_seconds) * 100));
    const milestone = progress.milestone_completed || progress.valid_watched_seconds >= video.duration_seconds * 0.5;
    const milestoneAt = progress.milestone_completed_at ? new Date(progress.milestone_completed_at) : milestone ? now : null;
    await tx.run("update watch_progress set watched_ranges = ?, valid_watched_seconds = ?, progress_percentage = ?, last_position_seconds = ?, milestone_completed = ?, milestone_completed_at = ?, updated_at = ? where id = ?", [progress.watched_ranges, progress.valid_watched_seconds, percentage, position, milestone, milestoneAt, now, progress.id]);

    const toolkit = milestone ? await tx.one<{ id: string }>("select id from toolkits where video_id = ?", [beat.video_id]) : null;
    return {
      outcome,
      session_id: sessionId,
      valid_watched_seconds: progress.valid_watched_seconds,
      progress_percentage: percentage,
      milestone_completed: milestone,
      last_position_seconds: position,
      unlocked: toolkit ? await evaluateAccess(tx, userId, toolkit.id) : false,
    };
  });
}

// ---------------------------------------------------------------- quiz

type StoredQuestion = { question: string; options: string[]; correct_index: number; explanation?: string };
export type Quiz = { id: string; passing_score: number; passed: boolean; questions: { question: string; options: string[] }[] };

/** The questions without the answer key. */
export async function getToolkitQuiz(userId: string, toolkitId: string): Promise<Quiz | null> {
  const quiz = await db.one<{ id: string; passing_score: number; questions: string }>(
    "select q.id, q.passing_score, q.questions from learning_quizzes q join toolkits t on t.id = q.toolkit_id where q.toolkit_id = ? and q.is_active and t.is_published",
    [toolkitId],
  );
  if (!quiz) return null;
  const passed = await db.one("select id from quiz_attempts where quiz_id = ? and user_id = ? and passed limit 1", [quiz.id, userId]);
  return {
    id: quiz.id,
    passing_score: quiz.passing_score,
    passed: Boolean(passed),
    questions: (JSON.parse(quiz.questions) as StoredQuestion[]).map(({ question, options }) => ({ question, options })),
  };
}

export type QuizResult =
  | { status: "milestone_required" | "too_many_attempts" | "invalid_answers" }
  | { status: "graded"; score: number; correct: number; total: number; passed: boolean; unlocked: boolean; explanations: string[] | null };

export function submitQuiz(userId: string, quizId: string, answers: number[]): Promise<QuizResult> {
  return transaction(async (tx) => {
    await lockActiveUser(tx, userId);
    const quiz = await tx.one<{ toolkit_id: string; video_id: string | null; passing_score: number; questions: string }>(
      "select q.toolkit_id, t.video_id, q.passing_score, q.questions from learning_quizzes q join toolkits t on t.id = q.toolkit_id where q.id = ? and q.is_active and t.is_published",
      [quizId],
    );
    if (!quiz) throw new ApiError(404, "not_found", "This quiz is no longer available.");
    if (!(await hasMilestone(tx, userId, quiz.video_id))) return { status: "milestone_required" };
    const recent = await tx.one<{ n: number }>("select count(*) as n from quiz_attempts where user_id = ? and quiz_id = ? and created_at > now(3) - interval 1 hour", [userId, quizId]);
    if (recent!.n >= 5) return { status: "too_many_attempts" };
    const questions = JSON.parse(quiz.questions) as StoredQuestion[];
    if (!questions.length || answers.length !== questions.length) return { status: "invalid_answers" };

    const correct = questions.filter((q, i) => q.correct_index === answers[i]).length;
    const score = Math.round((correct * 100) / questions.length);
    const passed = score >= quiz.passing_score;
    await tx.run("insert into quiz_attempts (id, user_id, quiz_id, score, passed) values (?, ?, ?, ?, ?)", [id(), userId, quizId, score, passed]);
    return {
      status: "graded",
      score,
      correct,
      total: questions.length,
      passed,
      unlocked: await evaluateAccess(tx, userId, quiz.toolkit_id),
      // explanations only after passing, so a failed try does not leak the key
      explanations: passed ? questions.map((q) => q.explanation ?? "") : null,
    };
  });
}

// ---------------------------------------------------------------- limits and counters

/** False when the key was used more than `limit` times in the window. Stored in MySQL, so it survives restarts. */
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number) {
  const hits = await transaction(async (tx) => {
    // MySQL applies these from left to right, so `hits` still sees the old window_start.
    await tx.run(
      `insert into rate_limits (id, window_start, hits) values (?, now(3), 1) on duplicate key update
         hits = if(window_start < now(3) - interval ? second, 1, hits + 1),
         window_start = if(window_start < now(3) - interval ? second, now(3), window_start)`,
      [key, windowSeconds, windowSeconds],
    );
    return (await tx.one<{ hits: number }>("select hits from rate_limits where id = ?", [key]))!.hits;
  });
  if (Math.random() < 0.01) await db.run("delete from rate_limits where window_start < now(3) - interval 1 day");
  return hits <= limit;
}

export const countToolkitView = (slug: string) =>
  db.run("insert into toolkit_view_counts (toolkit_id, day, views) select id, utc_date(), 1 from toolkits where slug = ? and is_published on duplicate key update views = views + 1", [slug]);
