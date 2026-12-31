import "server-only";
import { getPublishedToolkits, type Toolkit } from "./queries";
import { createClient } from "./supabase/server";

export type Progress = { video_id: string; valid_watched_seconds: number; progress_percentage: number; last_position_seconds: number; milestone_completed: boolean; updated_at: string };
export type DownloadLog = { id: string; downloaded_at: string; resource: { id: string; title: string; file_type: string; toolkit_id: string } | null };

/** Everything here is filtered to the given user as well as by Row Level Security. */
export async function getDashboard(userId: string) {
  const supabase = await createClient();
  const [toolkits, grants, progress, downloads, attempts] = await Promise.all([
    getPublishedToolkits(),
    supabase.from("access_grants").select("toolkit_id, grant_reason, granted_at, expires_at").eq("user_id", userId),
    supabase.from("watch_progress").select("video_id, valid_watched_seconds, progress_percentage, last_position_seconds, milestone_completed, updated_at").eq("user_id", userId).order("updated_at", { ascending: false }),
    supabase.from("download_logs").select("id, downloaded_at, resource:resources(id, title, file_type, toolkit_id)", { count: "exact" }).eq("user_id", userId).order("downloaded_at", { ascending: false }).limit(100),
    supabase.from("quiz_attempts").select("quiz_id, score, passed, created_at").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);
  for (const result of [grants, progress, downloads, attempts]) if (result.error) throw new Error(result.error.message);

  const now = new Date();
  const active = new Map((grants.data ?? []).filter((g) => !g.expires_at || new Date(g.expires_at) > now).map((g) => [g.toolkit_id, g]));
  const unlocked = toolkits.filter((t) => active.has(t.id));
  const progressRows = (progress.data ?? []) as unknown as Progress[];
  const learning = progressRows
    .map((p) => ({ progress: p, toolkit: toolkits.find((t) => t.video?.id === p.video_id) }))
    .filter((row): row is { progress: Progress; toolkit: Toolkit } => Boolean(row.toolkit));
  return {
    toolkits,
    unlocked,
    grantedAt: (id: string) => active.get(id)?.granted_at,
    learning,
    milestones: progressRows.filter((p) => p.milestone_completed).length,
    downloads: (downloads.data ?? []) as unknown as DownloadLog[],
    downloadCount: downloads.count ?? 0,
    attempts: attempts.data ?? [],
    availableResources: unlocked.reduce((sum, t) => sum + t.resources.length, 0),
  };
}
