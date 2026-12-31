import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ApiError, readJson, requireAdminApi, route } from "@/lib/api";
import { FILE_TYPES, type FileType } from "@/lib/constants";
import { createAdminClient, RESOURCE_BUCKET } from "@/lib/supabase/admin";
import { uploadRequestSchema } from "@/lib/validation";

/** Files go straight from the browser to private storage, because Vercel limits request bodies to 4.5 MB. */
export const POST = route(async (request) => {
  await requireAdminApi(request);
  const { file_name } = await readJson(request, uploadRequestSchema);
  const type = file_name.split(".").pop()?.toLowerCase() as FileType;
  if (!file_name.includes(".") || !FILE_TYPES.includes(type)) throw new ApiError(400, "bad_type", `Choose one of these file types: ${FILE_TYPES.join(", ")}.`);
  const path = `uploads/${randomUUID()}.${type}`;
  const { data, error } = await createAdminClient().storage.from(RESOURCE_BUCKET).createSignedUploadUrl(path);
  if (error) throw error;
  return NextResponse.json({ path, token: data.token });
});
