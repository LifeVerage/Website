import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, readJson, requireUser, route } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { heartbeatSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const profile = await requireUser();
  const input = await readJson(request, heartbeatSchema);
  await rateLimit(`heartbeat:${profile.id}`, 60, 60);

  // The user id comes from the session inside the database function, never from the request.
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_watch_heartbeat", {
    p_video: input.video_id,
    p_session: input.session_id as string,
    p_position: input.position,
    p_playing: input.playing,
    p_rate: input.playback_rate,
  });
  if (error?.code === "P0002") throw new ApiError(404, "not_found", "This video is not available.");
  if (error) throw error;
  return NextResponse.json(data);
});
