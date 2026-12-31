import { NextResponse } from "next/server";
import { createItem } from "@/lib/admin-data";
import { readJson, requireAdminApi, route } from "@/lib/api";
import { videoSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const admin = await requireAdminApi(request);
  const video = await createItem(admin.id, "youtube_videos", await readJson(request, videoSchema));
  return NextResponse.json({ video }, { status: 201 });
});
