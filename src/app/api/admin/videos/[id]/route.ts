import { NextResponse } from "next/server";
import { type IdContext, readId, readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { videoSchema } from "@/lib/validation";

export const PATCH = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const id = await readId(context);
  const input = await readJson(request, videoSchema);
  const { data, error } = await supabase.from("youtube_videos").update(input).eq("id", id).select().single();
  if (error) throwDbError(error);
  return NextResponse.json({ video: data });
});

export const DELETE = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const { error } = await supabase.from("youtube_videos").delete().eq("id", await readId(context)).select("id").single();
  if (error) throwDbError(error);
  return NextResponse.json({ ok: true });
});
