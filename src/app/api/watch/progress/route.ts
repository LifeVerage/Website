import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, route } from "@/lib/api";
import type { Progress } from "@/lib/dashboard";
import { db } from "@/lib/db";

export const GET = route(async (request) => {
  const profile = await requireUser();
  const videoId = z.uuid().optional().parse(new URL(request.url).searchParams.get("video_id") ?? undefined);
  const progress = await db.rows<Progress>(
    `select video_id, valid_watched_seconds, progress_percentage, last_position_seconds, milestone_completed, updated_at
     from watch_progress where user_id = ? ${videoId ? "and video_id = ?" : ""} order by updated_at desc`,
    videoId ? [profile.id, videoId] : [profile.id],
  );
  return NextResponse.json({ progress });
});
