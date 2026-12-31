import { NextResponse } from "next/server";
import { readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { videoSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const { supabase } = await requireAdminApi(request);
  const input = await readJson(request, videoSchema);
  const { data, error } = await supabase.from("youtube_videos").insert(input).select().single();
  if (error) throwDbError(error);
  return NextResponse.json({ video: data }, { status: 201 });
});
