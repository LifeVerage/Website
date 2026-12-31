import "server-only";
import { db } from "./db";
import { getActiveGrants, getPublishedToolkits, type Toolkit } from "./queries";

export type Progress = { video_id: string; valid_watched_seconds: number; progress_percentage: number; last_position_seconds: number; milestone_completed: boolean; updated_at: string };
export type DownloadLog = { id: string; downloaded_at: string; resource: { id: string; title: string; file_type: string; toolkit_id: string } | null };

/** Everything here is filtered to the given user, who must come from the session. */
export async function getDashboard(userId: string) {
  type LogRow = { id: string; downloaded_at: string; resource_id: string; title: string; file_type: string; toolkit_id: string; is_published: boolean };
  const [toolkits, grants, progressRows, logs, total, attempts] = await Promise.all([
    getPublishedToolkits(),
    getActiveGrants(userId),
    db.rows<Progress>("select video_id, valid_watched_seconds, progress_percentage, last_position_seconds, milestone_completed, updated_at from watch_progress where user_id = ? order by updated_at desc", [userId]),
    db.rows<LogRow>(
      `select l.id, l.downloaded_at, l.resource_id, r.title, r.file_type, r.toolkit_id, t.is_published from download_logs l
       join resources r on r.id = l.resource_id join toolkits t on t.id = r.toolkit_id where l.user_id = ? order by l.downloaded_at desc limit 100`,
      [userId],
    ),
    db.one<{ n: number }>("select count(*) as n from download_logs where user_id = ?", [userId]),
    db.rows<{ quiz_id: string; score: number; passed: boolean; created_at: string }>("select quiz_id, score, passed, created_at from quiz_attempts where user_id = ? order by created_at desc", [userId]),
  ]);
  const downloads: DownloadLog[] = logs.map((l) => ({ id: l.id, downloaded_at: l.downloaded_at, resource: l.is_published ? { id: l.resource_id, title: l.title, file_type: l.file_type, toolkit_id: l.toolkit_id } : null }));
  const active = new Map(grants.map((g) => [g.toolkit_id, g]));
  const unlocked = toolkits.filter((t) => active.has(t.id));
  const learning = progressRows
    .map((p) => ({ progress: p, toolkit: toolkits.find((t) => t.video?.id === p.video_id) }))
    .filter((row): row is { progress: Progress; toolkit: Toolkit } => Boolean(row.toolkit));
  return {
    toolkits,
    unlocked,
    grantedAt: (id: string) => active.get(id)?.granted_at,
    learning,
    milestones: progressRows.filter((p) => p.milestone_completed).length,
    downloads,
    downloadCount: total?.n ?? 0,
    attempts,
    availableResources: unlocked.reduce((sum, t) => sum + t.resources.length, 0),
  };
}
