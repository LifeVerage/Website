import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "./env";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

const RESOURCE_COLUMNS =
  "id, toolkit_id, title, description, preview_points, thumbnail_url, file_type, file_size, category, created_at, updated_at" as const;
const TOOLKIT_COLUMNS =
  `id, title, slug, description, unlock_rule, is_published, created_at, updated_at, video:youtube_videos(id, youtube_video_id, title, description, thumbnail_url, duration_seconds), resources(${RESOURCE_COLUMNS})` as const;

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

export const getPublishedToolkits = cache(async (): Promise<Toolkit[]> => {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("toolkits")
    .select(TOOLKIT_COLUMNS)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .order("title");
  if (error) throw new Error(`Could not load toolkits: ${error.message}`);
  return data as unknown as Toolkit[];
});

/** Admins can open drafts through Row Level Security; everyone else gets null. */
export const getToolkit = cache(async (slug: string): Promise<Toolkit | null> => {
  if (!isSupabaseConfigured || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("toolkits").select(TOOLKIT_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Could not load the toolkit: ${error.message}`);
  return data as unknown as Toolkit | null;
});

export type Quiz = { id: string; passing_score: number; passed: boolean; questions: { question: string; options: string[] }[] };

export type LearnerState = {
  watched: number;
  percentage: number;
  position: number;
  milestone: boolean;
  quiz: Quiz | null;
  unlocked: boolean;
};

/** Signed-out visitors may know that a quiz exists, but not what is in it. */
export async function hasActiveQuiz(toolkitId: string) {
  const { count } = await createAdminClient().from("learning_quizzes").select("id", { count: "exact", head: true }).eq("toolkit_id", toolkitId).eq("is_active", true);
  return Boolean(count);
}

/** The signed-in learner's own state for one toolkit. */
export async function getLearnerState(toolkit: Toolkit, userId: string): Promise<LearnerState> {
  const supabase = await createClient();
  const [progress, quiz, access] = await Promise.all([
    toolkit.video
      ? supabase
          .from("watch_progress")
          .select("valid_watched_seconds, progress_percentage, last_position_seconds, milestone_completed")
          .eq("video_id", toolkit.video.id)
          .eq("user_id", userId)
          .maybeSingle()
      : null,
    supabase.rpc("get_toolkit_quiz", { p_toolkit: toolkit.id }),
    supabase.rpc("check_toolkit_access", { p_toolkit: toolkit.id }),
  ]);
  const p = progress?.data;
  return {
    watched: Number(p?.valid_watched_seconds ?? 0),
    percentage: Number(p?.progress_percentage ?? 0),
    position: Number(p?.last_position_seconds ?? 0),
    milestone: p?.milestone_completed ?? false,
    quiz: (quiz.data as Quiz | null) ?? null,
    unlocked: access.data === true,
  };
}
