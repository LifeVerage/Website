import "server-only";
import { cache } from "react";
import { getProfile } from "./auth";
import { db } from "./db";
import { isDatabaseConfigured } from "./env.server";
import { checkToolkitAccess, getToolkitQuiz, type Quiz } from "./learning";

export type { Quiz };

/** Leaves file_path out on purpose: pages must not reveal where a file is stored. */
export const RESOURCE_COLUMNS = "id, toolkit_id, title, description, preview_points, thumbnail_url, file_type, file_size, category, created_at, updated_at";

export type Resource = {
  id: string;
  toolkit_id: string;
  title: string;
  description: string;
  preview_points: string[];
  thumbnail_url: string | null;
  file_type: string;
  file_size: number;
  category: string;
  created_at: string;
  updated_at: string;
};
export type Video = {
  id: string;
  youtube_video_id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  duration_seconds: number;
};
export type Toolkit = {
  id: string;
  title: string;
  slug: string;
  description: string;
  unlock_rule: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  video: Video | null;
  resources: Resource[];
};

type ResourceRow = Omit<Resource, "preview_points"> & { preview_points: string };
export const toResource = (row: ResourceRow): Resource => ({ ...row, preview_points: JSON.parse(row.preview_points) });

type ToolkitRow = Omit<Toolkit, "video" | "resources"> & { video_id: string | null };

/** Adds each toolkit's files and its video. A video that is not published stays out. */
async function withContents(toolkits: ToolkitRow[]): Promise<Toolkit[]> {
  if (!toolkits.length) return [];
  const videoIds = toolkits.map((t) => t.video_id).filter((id) => id !== null);
  const [resources, videos] = await Promise.all([
    db.rows<ResourceRow>(`select ${RESOURCE_COLUMNS} from resources where toolkit_id in (?) order by created_at, id`, [toolkits.map((t) => t.id)]),
    videoIds.length ? db.rows<Video>("select id, youtube_video_id, title, description, thumbnail_url, duration_seconds from youtube_videos where is_published and id in (?)", [videoIds]) : [],
  ]);
  return toolkits.map(({ video_id, ...t }) => ({
    ...t,
    video: videos.find((v) => v.id === video_id) ?? null,
    resources: resources.filter((r) => r.toolkit_id === t.id).map(toResource),
  }));
}

const TOOLKIT_COLUMNS = "id, title, slug, description, video_id, unlock_rule, is_published, created_at, updated_at";

export const getPublishedToolkits = cache(async (): Promise<Toolkit[]> => {
  if (!isDatabaseConfigured) return [];
  return withContents(await db.rows<ToolkitRow>(`select ${TOOLKIT_COLUMNS} from toolkits where is_published order by created_at desc, title`));
});

/** Admins can open drafts; everyone else gets null. */
export const getToolkit = cache(async (slug: string): Promise<Toolkit | null> => {
  if (!isDatabaseConfigured || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const toolkit = await db.one<ToolkitRow>(`select ${TOOLKIT_COLUMNS} from toolkits where slug = ?`, [slug]);
  if (!toolkit) return null;
  if (!toolkit.is_published) {
    const profile = await getProfile();
    if (profile?.role !== "admin" || profile.account_status !== "active") return null;
  }
  return (await withContents([toolkit]))[0];
});

export type LearnerState = {
  watched: number;
  percentage: number;
  position: number;
  milestone: boolean;
  quiz: Quiz | null;
  unlocked: boolean;
};

/** Signed-out visitors may know that a quiz exists, but not what is in it. */
export const hasActiveQuiz = async (toolkitId: string) => Boolean(await db.one("select id from learning_quizzes where toolkit_id = ? and is_active", [toolkitId]));

/** The signed-in learner's own state for one toolkit. */
export async function getLearnerState(toolkit: Toolkit, userId: string): Promise<LearnerState> {
  const [progress, quiz, unlocked] = await Promise.all([
    toolkit.video
      ? db.one<{ valid_watched_seconds: number; progress_percentage: number; last_position_seconds: number; milestone_completed: boolean }>(
          "select valid_watched_seconds, progress_percentage, last_position_seconds, milestone_completed from watch_progress where user_id = ? and video_id = ?",
          [userId, toolkit.video.id],
        )
      : null,
    getToolkitQuiz(userId, toolkit.id),
    checkToolkitAccess(userId, toolkit.id),
  ]);
  return {
    watched: progress?.valid_watched_seconds ?? 0,
    percentage: progress?.progress_percentage ?? 0,
    position: progress?.last_position_seconds ?? 0,
    milestone: progress?.milestone_completed ?? false,
    quiz,
    unlocked,
  };
}

/** The toolkits this person can open right now. */
export const getActiveGrants = (userId: string) =>
  db.rows<{ toolkit_id: string; granted_at: string }>("select toolkit_id, granted_at from access_grants where user_id = ? and (expires_at is null or expires_at > now(3))", [userId]);
