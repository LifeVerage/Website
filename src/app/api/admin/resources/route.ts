import { NextResponse } from "next/server";
import { removeFiles, verifyUpload } from "@/lib/admin-files";
import { readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { resourceSchema, uploadPathSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const { supabase } = await requireAdminApi(request);
  const { upload_path, ...input } = await readJson(request, resourceSchema.extend({ upload_path: uploadPathSchema }));
  const file = await verifyUpload(upload_path);
  const { data, error } = await supabase.from("resources").insert({ ...input, ...file }).select("id").single();
  if (error) {
    await removeFiles([file.file_path]);
    throwDbError(error);
  }
  return NextResponse.json({ resource: data }, { status: 201 });
});
