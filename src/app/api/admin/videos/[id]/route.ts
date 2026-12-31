import { NextResponse } from "next/server";
import { deleteItem, updateItem } from "@/lib/admin-data";
import { type IdContext, readId, readJson, requireAdminApi, route } from "@/lib/api";
import { videoSchema } from "@/lib/validation";

export const PATCH = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  const { after } = await updateItem(admin.id, "youtube_videos", await readId(context), await readJson(request, videoSchema));
  return NextResponse.json({ video: after });
});

export const DELETE = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  await deleteItem(admin.id, "youtube_videos", await readId(context));
  return NextResponse.json({ ok: true });
});
