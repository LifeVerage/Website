import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, route } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export const GET = route(async (request) => {
  const profile = await requireUser();
  const videoId = z.uuid().optional().parse(new URL(request.url).searchParams.get("video_id") ?? undefined);
  const supabase = await createClient();
  let query = supabase
    .from("watch_progress")
    .select("video_id, valid_watched_seconds, progress_percentage, last_position_seconds, milestone_completed, updated_at")
    .eq("user_id", profile.id);
  if (videoId) query = query.eq("video_id", videoId);
  const { data, error } = await query.order("updated_at", { ascending: false });
  if (error) throw error;
  return NextResponse.json({ progress: data });
});
